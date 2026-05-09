import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DownloadCard, type DownloadItem } from "@/components/DownloadCard";
import { Download } from "lucide-react";

export const Route = createFileRoute("/telechargements")({
  head: () => ({ meta: [
    { title: "Téléchargements — NoirFlix" },
    { name: "description", content: "Logiciels, applis et jeux à télécharger sur NoirFlix." },
  ] }),
  component: TelechargementsPage,
});

function TelechargementsPage() {
  const [items, setItems] = useState<DownloadItem[] | null>(null);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    supabase.from("downloads").select("*").order("created_at", { ascending: false })
      .then(({ data }) => setItems((data as DownloadItem[]) ?? []));
  }, []);

  const filtered = (items ?? []).filter((i) => filter === "all" || i.platform === filter || i.category === filter);

  const filters = [
    { k: "all", label: "Tout" },
    { k: "ios", label: "🍎 iOS" },
    { k: "android", label: "🤖 Android" },
    { k: "pc", label: "💻 PC" },
    { k: "musique", label: "🎵 Musique" },
    { k: "video", label: "🎬 Vidéo" },
    { k: "jeu", label: "🎮 Jeu" },
    { k: "outil", label: "🛠️ Outil" },
  ];

  return (
    <main className="pt-28 pb-20 px-4 md:px-6 max-w-6xl mx-auto">
      <header className="mb-8 animate-fade-up">
        <div className="inline-flex items-center gap-2 tag mb-3">
          <Download className="h-3.5 w-3.5" /> Téléchargements
        </div>
        <h1 className="text-display text-3xl md:text-5xl font-extrabold">
          <span className="text-gradient-neon">Apps & logiciels</span> vérifiés
        </h1>
        <p className="text-white/60 mt-2 max-w-2xl">Sélection de téléchargements rapides et sécurisés.</p>
      </header>

      <div className="flex flex-wrap gap-2 mb-6">
        {filters.map((f) => (
          <button
            key={f.k}
            onClick={() => setFilter(f.k)}
            className={`pill px-4 h-9 text-sm font-medium transition-all ${
              filter === f.k ? "gradient-cyber text-white shadow-neon" : "glass hover:bg-white/10"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {items === null ? (
        <div className="text-white/50">Chargement…</div>
      ) : filtered.length === 0 ? (
        <div className="glass rounded-3xl p-10 text-center text-white/60">
          Aucun téléchargement pour le moment. Reviens bientôt !
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
          {filtered.map((it) => <DownloadCard key={it.id} item={it} />)}
        </div>
      )}
    </main>
  );
}
