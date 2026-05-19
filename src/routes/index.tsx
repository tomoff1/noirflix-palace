import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { PillNavbar } from "@/components/PillNavbar";
import { Footer } from "@/components/Footer";
import { LiveTicker } from "@/components/LiveTicker";
import { PresencePanel } from "@/components/PresencePanel";
import { DownloadCard, type DownloadItem } from "@/components/DownloadCard";
import { Logo } from "@/components/Logo";
import { Play, Film, Download, MessageSquare, Gamepad2, MailPlus, ArrowRight, Sparkles, Gift, Clapperboard } from "lucide-react";
import { NewBadge } from "@/components/NewBadge";

export const Route = createFileRoute("/")({
  component: Index,
});

type Movie = {
  id: string; title: string; poster_url: string | null; backdrop_url: string | null;
  release_year: number | null; views_count: number; created_at: string;
  description: string | null; quality: string | null;
  categories: { name: string } | null;
};

const greeting = () => {
  const h = new Date().getHours();
  if (h < 6) return "Bonne nuit";
  if (h < 12) return "Bonjour";
  if (h < 18) return "Bon après-midi";
  return "Bonsoir";
};

function Index() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [films, setFilms] = useState<Movie[]>([]);
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase.from("movies").select("*, categories(name)").order("created_at", { ascending: false }).limit(5)
      .then(({ data }) => setFilms((data as unknown as Movie[]) ?? []));
    supabase.from("downloads").select("*").order("created_at", { ascending: false }).limit(3)
      .then(({ data }) => setDownloads((data as DownloadItem[]) ?? []));
  }, [user]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><Film className="h-10 w-10 text-violet-neon animate-pulse" /></div>;
  }

  if (!user) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <PillNavbar />
        <section className="relative min-h-screen flex items-center justify-center px-4 pt-28 pb-16">
          <div className="relative z-10 text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 mb-8 pill glass px-4 py-2 animate-fade-up">
              <Sparkles className="h-3.5 w-3.5 text-pink-neon" />
              <span className="text-xs font-semibold tracking-wider text-white/80">Tout-en-un · Films · Apps · Communauté</span>
            </div>
            <h1 className="text-display text-6xl md:text-8xl font-extrabold mb-6 leading-[0.95] animate-fade-up delay-100">
              <span className="text-gradient-neon">NOIRFLIX</span>
            </h1>
            <p className="text-xl md:text-2xl text-white/80 mb-10 animate-fade-up delay-200">
              Films illimités, applis vérifiées, chat en direct, quiz et plus encore.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 animate-fade-up delay-300">
              <button onClick={() => navigate({ to: "/auth" })} className="pill gradient-cyber px-7 h-14 inline-flex items-center gap-2 font-semibold text-white shadow-pink-glow text-base">
                <Play className="h-5 w-5 fill-current" /> Commencer gratuitement
              </button>
              <Link to="/auth" className="pill glass px-6 h-14 inline-flex items-center text-sm text-white/80 hover:bg-white/10 transition-colors">
                Déjà inscrit ? <span className="ml-2 text-cyan-neon font-semibold">Se connecter</span>
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-4 max-w-xl mx-auto mt-16 animate-fade-up delay-500">
              {[{ n: "10K+", l: "Films" }, { n: "500+", l: "Apps" }, { n: "24/7", l: "Communauté" }].map((s) => (
                <div key={s.l} className="glass rounded-2xl p-4">
                  <div className="text-display text-2xl md:text-3xl font-extrabold text-gradient-neon">{s.n}</div>
                  <div className="text-[11px] uppercase tracking-wider text-white/50 mt-0.5">{s.l}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
        <Footer />
      </div>
    );
  }

  const displayName = (user.user_metadata as any)?.display_name || user.email?.split("@")[0] || "Invité";

  return (
    <div className="min-h-screen pb-10">
      <PillNavbar />
      <main className="pt-24 pb-10 px-4 md:px-6 max-w-6xl mx-auto space-y-6">
        {/* Promo ticker tout en haut, comme Game2Move */}
        <LiveTicker />

        {/* Welcome card */}
        <section className="glass-strong rounded-3xl p-6 md:p-8 animate-fade-up shadow-pop relative overflow-hidden">
          <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full gradient-cyber opacity-20 blur-3xl" />
          <div className="relative flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-display text-3xl md:text-5xl font-extrabold leading-tight">
                Bienvenue, <span className="text-gradient-neon">{displayName}</span> 👋
              </h1>
              <div className="mt-4 inline-flex items-center gap-2 pill glass px-3 py-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--neon-green)] shadow-[0_0_10px_var(--neon-green)] animate-pulse" />
                <span className="text-xs font-semibold text-white/80">Connecté sur Noirflix</span>
                <span className="text-[10px] text-white/40 hidden sm:inline">· {greeting()}</span>
              </div>
            </div>
            <Logo size={48} />
          </div>
        </section>

        {/* Quick actions */}
        <section className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { to: "/browse", label: "Films", icon: Film, color: "text-cyan-neon" },
            { to: "/telechargements", label: "Téléchargements", icon: Download, color: "text-green-neon" },
            { to: "/discussion", label: "Discussion", icon: MessageSquare, color: "text-pink-neon" },
            { to: "/inviter", label: "Inviter", icon: Gift, color: "text-yellow-neon" },
            { to: "/demande-film", label: "Demande", icon: MailPlus, color: "text-violet-neon" },
          ].map((a) => {
            const I = a.icon;
            return (
              <Link key={a.to} to={a.to} className="glass rounded-2xl p-4 hover:bg-white/10 hover:-translate-y-0.5 transition-all flex flex-col items-start gap-2">
                <I className={`h-5 w-5 ${a.color}`} />
                <span className="font-semibold text-sm">{a.label}</span>
              </Link>
            );
          })}
        </section>

        {/* Presence */}
        <PresencePanel />

        {/* Latest films */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-display text-xl md:text-2xl font-bold inline-flex items-center gap-2">
              <Film className="h-5 w-5 text-cyan-neon" /> Derniers films ajoutés
              <span className="tag text-white/60 ml-2 hidden sm:inline">Les 5 plus récents</span>
            </h2>
            <Link to="/browse" className="text-xs text-cyan-neon inline-flex items-center gap-1 hover:underline">Tout voir <ArrowRight className="h-3 w-3" /></Link>
          </div>
          {films.length === 0 ? (
            <div className="glass rounded-2xl p-8 text-center text-white/50">Aucun film pour le moment.</div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {films.map((m) => (
                <Link key={m.id} to="/movie/$id" params={{ id: m.id }} className="group glass rounded-2xl overflow-hidden hover:-translate-y-0.5 transition-all relative">
                  <NewBadge created_at={m.created_at} className="absolute top-2 left-2 z-10" />
                  <div className="aspect-[2/3] bg-white/5 overflow-hidden">
                    {m.poster_url ? (
                      <img src={m.poster_url} alt={m.title} loading="lazy" decoding="async" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : <div className="w-full h-full flex items-center justify-center text-3xl">🎬</div>}
                  </div>
                  <div className="p-3">
                    <div className="text-sm font-semibold truncate">{m.title}</div>
                    <div className="text-[10px] text-white/50 mt-0.5">{m.release_year ?? "—"} · {m.views_count} vues</div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Latest downloads */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-display text-xl md:text-2xl font-bold inline-flex items-center gap-2">
              <Download className="h-5 w-5 text-green-neon" /> Derniers téléchargements
            </h2>
            <Link to="/telechargements" className="text-xs text-green-neon inline-flex items-center gap-1 hover:underline">Tout voir <ArrowRight className="h-3 w-3" /></Link>
          </div>
          {downloads.length === 0 ? (
            <div className="glass rounded-2xl p-8 text-center text-white/50">Bientôt des apps à télécharger.</div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {downloads.map((d) => <DownloadCard key={d.id} item={d} />)}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
