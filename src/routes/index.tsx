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
import { Play, Film, Download, MessageSquare, Gamepad2, MailPlus, ArrowRight, Sparkles, Gift, Clapperboard, Flame, Eye } from "lucide-react";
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
  const [topFilms, setTopFilms] = useState<Movie[]>([]);
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase.from("movies").select("*, categories(name)").order("created_at", { ascending: false }).limit(5)
      .then(({ data }) => setFilms((data as unknown as Movie[]) ?? []));
    supabase.from("movies").select("*, categories(name)").order("views_count", { ascending: false }).limit(10)
      .then(({ data }) => setTopFilms(((data as unknown as Movie[]) ?? []).filter((m) => (m.views_count ?? 0) > 0)));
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

        {/* Most watched */}
        {topFilms.length > 0 && (
          <section>
            <div className="flex items-end justify-between mb-3 gap-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-pink-neon mb-1">Tendances</div>
                <h2 className="text-display text-xl md:text-2xl font-bold inline-flex items-center gap-2">
                  <Flame className="h-5 w-5 text-pink-neon" /> Les plus regardés
                </h2>
              </div>
              <Link to="/browse" className="pill-border px-4 h-10 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white/10 transition-colors whitespace-nowrap">
                Tout voir <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="flex gap-4 overflow-x-auto pb-3 -mx-4 px-4 md:mx-0 md:px-0 snap-x snap-mandatory">
              {topFilms.map((m, i) => (
                <Link
                  key={m.id}
                  to="/movie/$id"
                  params={{ id: m.id }}
                  className="group relative shrink-0 w-[150px] sm:w-[170px] snap-start"
                >
                  <div className="relative aspect-[2/3] rounded-2xl overflow-hidden glass-strong shadow-pop">
                    {m.poster_url || m.backdrop_url ? (
                      <img
                        src={m.poster_url || m.backdrop_url || ""}
                        alt={`Affiche du film ${m.title}`}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-5xl">🎬</div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
                    <span className="absolute top-2 left-2 text-display text-3xl font-extrabold text-gradient-neon drop-shadow-lg leading-none">
                      {i + 1}
                    </span>
                    <span className="absolute bottom-2 left-2 pill-border px-2 h-6 inline-flex items-center gap-1 text-[10px] font-semibold bg-black/60 backdrop-blur">
                      <Eye className="h-3 w-3 text-cyan-neon" /> {m.views_count.toLocaleString("fr-FR")}
                    </span>
                  </div>
                  <div className="mt-2 text-sm font-semibold line-clamp-2 leading-snug">{m.title}</div>
                  {m.release_year && <div className="text-[11px] text-white/40">{m.release_year}</div>}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Latest films — full-width poster cards */}
        <section>
          <div className="flex items-end justify-between mb-3 gap-3">
            <div>

              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-neon mb-1">À regarder</div>
              <h2 className="text-display text-xl md:text-2xl font-bold inline-flex items-center gap-2">
                <Clapperboard className="h-5 w-5 text-cyan-neon" /> Derniers films ajoutés
              </h2>
            </div>
            <Link to="/browse" className="pill-border px-4 h-10 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white/10 transition-colors whitespace-nowrap">
              Voir les films <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {films.length === 0 ? (
            <div className="glass rounded-2xl p-8 text-center text-white/50">Aucun film pour le moment.</div>
          ) : (
            <div className="space-y-4">
              {films.map((m) => {
                const date = new Date(m.created_at).toLocaleString("fr-FR", {
                  day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
                });
                const cat = m.categories?.name;
                return (
                  <Link
                    key={m.id}
                    to="/movie/$id"
                    params={{ id: m.id }}
                    className="group relative block rounded-3xl overflow-hidden glass-strong shadow-pop hover:-translate-y-0.5 transition-all"
                  >
                    <NewBadge created_at={m.created_at} className="absolute top-3 right-3 z-20" />
                    <div className="relative aspect-[3/4] sm:aspect-[16/10] w-full bg-white/5 overflow-hidden">
                      {m.poster_url || m.backdrop_url ? (
                        <img
                          src={m.backdrop_url || m.poster_url || ""}
                          alt={m.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-6xl">🎬</div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-5 md:p-6">
                        <div className="text-[11px] text-white/70 font-medium">
                          Ajouté le <span className="text-cyan-neon">{date}</span>
                        </div>
                        <h3 className="text-display text-2xl md:text-3xl font-extrabold mt-1 uppercase tracking-tight drop-shadow-lg">
                          {m.title}
                        </h3>
                        {m.description && (
                          <p className="text-sm text-white/80 mt-2 line-clamp-3 max-w-2xl">
                            {m.description}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-2 mt-3">
                          {cat && (
                            <span className="pill-border px-3 h-7 inline-flex items-center gap-1.5 text-[11px] font-semibold bg-black/40 backdrop-blur">
                              🎭 {cat}
                            </span>
                          )}
                          {m.quality && (
                            <span className="pill-border px-3 h-7 inline-flex items-center gap-1.5 text-[11px] font-semibold bg-black/40 backdrop-blur text-cyan-neon">
                              ✨ {m.quality}
                            </span>
                          )}
                          {m.release_year && (
                            <span className="pill-border px-3 h-7 inline-flex items-center text-[11px] font-semibold bg-black/40 backdrop-blur">
                              {m.release_year}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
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
