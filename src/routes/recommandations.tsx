import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { PillNavbar } from "@/components/PillNavbar";
import { Footer } from "@/components/Footer";
import { recommendForUser } from "@/lib/user-ai.functions";
import { Sparkles, RefreshCw, Film } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/recommandations")({
  head: () => ({ meta: [{ title: "Recommandations IA — NoirFlix" }] }),
  component: RecoPage,
});

type Item = { id: string; reason: string; title?: string; poster_url?: string; release_year?: number };

function RecoPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const recoFn = useServerFn(recommendForUser);
  const [items, setItems] = useState<Item[]>([]);
  const [summary, setSummary] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [posters, setPosters] = useState<Record<string, string>>({});

  const generate = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Non authentifié");
      const out: any = await recoFn({ data: { accessToken: session.access_token } });
      setItems(out.items ?? []);
      setSummary(out.summary ?? "");
      const ids = (out.items ?? []).map((i: Item) => i.id);
      if (ids.length) {
        const { data } = await supabase.from("movies").select("id, poster_url").in("id", ids);
        const map: Record<string, string> = {};
        (data ?? []).forEach((m: any) => { if (m.poster_url) map[m.id] = m.poster_url; });
        setPosters(map);
      }
    } catch (e: any) {
      toast.error(e?.message ?? "Erreur IA");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (user && items.length === 0) generate();
    // eslint-disable-next-line
  }, [user]);

  if (loading) return <div className="min-h-screen" />;
  if (!user) { navigate({ to: "/auth" }); return null; }

  return (
    <div className="min-h-screen pb-10">
      <PillNavbar />
      <main className="pt-24 pb-10 px-4 md:px-6 max-w-6xl mx-auto space-y-6">
        <section className="glass-strong rounded-3xl p-6 shadow-pop animate-fade-up relative overflow-hidden">
          <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full gradient-cyber opacity-20 blur-3xl" />
          <div className="relative">
            <div className="inline-flex items-center gap-2 pill bg-white/5 px-3 py-1 text-xs">
              <Sparkles className="h-3.5 w-3.5 text-pink-neon" /> Personnalisé pour toi
            </div>
            <h1 className="text-display text-3xl md:text-4xl font-extrabold mt-3 text-gradient-neon">
              Tes recommandations IA
            </h1>
            <p className="text-sm text-white/70 mt-2 max-w-2xl">
              {summary || "Noiri analyse ton historique pour te suggérer 6 films choisis sur mesure."}
            </p>
            <button onClick={generate} disabled={busy}
              className="mt-4 pill h-11 px-5 gradient-cyber inline-flex items-center gap-2 font-semibold text-white shadow-pink-glow disabled:opacity-50">
              <RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} />
              {busy ? "Analyse en cours…" : "Régénérer"}
            </button>
          </div>
        </section>

        {busy && items.length === 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] rounded-2xl bg-white/5 animate-pulse" />
            ))}
          </div>
        )}

        {!busy && items.length === 0 && (
          <div className="glass rounded-3xl p-10 text-center text-white/60">
            <Film className="h-12 w-12 mx-auto mb-3 opacity-50" />
            Regarde quelques films d'abord pour obtenir des recommandations sur mesure.
          </div>
        )}

        {items.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {items.map((it, idx) => (
              <Link key={it.id} to="/movie/$id" params={{ id: it.id }}
                className="group glass-strong rounded-2xl overflow-hidden hover:shadow-pink-glow transition-all animate-fade-up"
                style={{ animationDelay: `${idx * 60}ms` }}>
                <div className="aspect-[2/3] bg-black/40 overflow-hidden relative">
                  {posters[it.id] ? (
                    <img src={posters[it.id]} alt={it.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/30">
                      <Film className="h-12 w-12" />
                    </div>
                  )}
                  <div className="absolute top-2 left-2 pill bg-black/60 backdrop-blur px-2 py-0.5 text-[10px] font-bold text-cyan-neon">
                    #{idx + 1}
                  </div>
                </div>
                <div className="p-3">
                  <div className="font-bold text-sm truncate">{it.title}</div>
                  {it.release_year && <div className="text-[10px] text-white/40">{it.release_year}</div>}
                  <p className="text-[11px] text-white/70 mt-2 line-clamp-3 italic">"{it.reason}"</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
