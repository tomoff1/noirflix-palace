import { Download as DLIcon, ThumbsUp, ThumbsDown } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export type DownloadItem = {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  file_url: string;
  platform: string;
  category: string;
  version: string | null;
  size_mb: number | null;
  downloads_count: number;
  created_at: string;
};

const platformEmoji: Record<string, string> = {
  ios: "🍎", android: "🤖", pc: "💻", mac: "🖥️", web: "🌐",
};
const categoryEmoji: Record<string, string> = {
  musique: "🎵", video: "🎬", jeu: "🎮", outil: "🛠️", systeme: "⚙️",
};

export function DownloadCard({ item }: { item: DownloadItem }) {
  const { user } = useAuth();
  const [up, setUp] = useState(0);
  const [down, setDown] = useState(0);
  const [my, setMy] = useState<-1 | 0 | 1>(0);
  const [count, setCount] = useState(item.downloads_count);

  useEffect(() => {
    supabase.from("download_votes").select("user_id,value").eq("download_id", item.id).then(({ data }) => {
      const list = (data ?? []) as { user_id: string; value: number }[];
      setUp(list.filter((v) => v.value === 1).length);
      setDown(list.filter((v) => v.value === -1).length);
      const mine = list.find((v) => v.user_id === user?.id);
      setMy((mine?.value ?? 0) as -1 | 0 | 1);
    });
  }, [item.id, user?.id]);

  const vote = async (value: 1 | -1) => {
    if (!user) return toast.error("Connecte-toi pour voter");
    if (my === value) {
      await supabase.from("download_votes").delete().eq("download_id", item.id).eq("user_id", user.id);
      if (value === 1) setUp((n) => n - 1); else setDown((n) => n - 1);
      setMy(0);
    } else {
      await supabase.from("download_votes").upsert({ download_id: item.id, user_id: user.id, value }, { onConflict: "download_id,user_id" });
      if (value === 1) { setUp((n) => n + 1); if (my === -1) setDown((n) => n - 1); }
      else { setDown((n) => n + 1); if (my === 1) setUp((n) => n - 1); }
      setMy(value);
    }
  };

  const startDownload = () => {
    if (!item.file_url) {
      toast.error("Fichier indisponible");
      return;
    }
    // Ouvrir immédiatement pour éviter le blocage popup du navigateur
    const win = window.open(item.file_url, "_blank", "noopener,noreferrer");
    if (!win) {
      // Fallback : navigation directe
      window.location.href = item.file_url;
    }
    setCount((n) => n + 1);
    supabase.rpc("increment_download", { _id: item.id }).then(({ error }) => {
      if (error) console.error("increment_download:", error);
    });
  };

  return (
    <article className="glass rounded-3xl p-4 md:p-5 transition-all hover:shadow-card-hover hover:-translate-y-0.5">
      <div className="aspect-video rounded-2xl bg-white/5 overflow-hidden flex items-center justify-center mb-4">
        {item.image_url ? (
          <img src={item.image_url} alt={item.title} className="w-full h-full object-contain p-4" />
        ) : (
          <span className="text-5xl">{categoryEmoji[item.category] ?? "📦"}</span>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5 mb-2">
        <span className="tag">{platformEmoji[item.platform] ?? "📦"} {item.platform.toUpperCase()}</span>
        <span className="tag">{categoryEmoji[item.category] ?? "📦"} {item.category}</span>
        {item.version && <span className="tag text-cyan-neon">v{item.version}</span>}
      </div>
      <h3 className="text-lg font-bold mb-1">{item.title}</h3>
      {item.description && <p className="text-sm text-white/60 line-clamp-2 mb-3">{item.description}</p>}
      <div className="flex items-center justify-between text-xs text-white/50 mb-3">
        {item.size_mb ? <span className="tag">📦 {item.size_mb} Mo</span> : <span />}
        <span>Ajouté le {new Date(item.created_at).toLocaleDateString("fr-FR")}</span>
      </div>
      <div className="flex items-center gap-2 mb-3">
        <span className="tag text-green-neon">📥 {count} téléchargements</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={startDownload}
          className="flex-1 pill h-11 gradient-cyber text-white font-semibold text-sm inline-flex items-center justify-center gap-2 hover:scale-[1.02] transition-transform shadow-neon"
        >
          <DLIcon className="h-4 w-4" /> Télécharger
        </button>
        <button onClick={() => vote(1)} className={`pill h-11 px-3 inline-flex items-center gap-1 text-sm ${my === 1 ? "bg-[var(--neon-green)]/20 text-green-neon" : "bg-white/5 hover:bg-white/10"}`}>
          <ThumbsUp className="h-4 w-4" /> {up}
        </button>
        <button onClick={() => vote(-1)} className={`pill h-11 px-3 inline-flex items-center gap-1 text-sm ${my === -1 ? "bg-[var(--neon-pink)]/20 text-pink-neon" : "bg-white/5 hover:bg-white/10"}`}>
          <ThumbsDown className="h-4 w-4" /> {down}
        </button>
      </div>
    </article>
  );
}
