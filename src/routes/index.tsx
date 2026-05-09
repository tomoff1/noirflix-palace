import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { MovieRow, type Movie } from "@/components/MovieRow";
import { ContinueWatchingRow, type ContinueItem } from "@/components/ContinueWatchingRow";
import { ReviewsWall } from "@/components/ReviewsWall";
import { Button } from "@/components/ui/button";
import { Play, Film, Sparkles, Tv, Smartphone, Download, Check } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Index,
});

type Cat = { id: string; name: string; slug: string };

function Index() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [hero, setHero] = useState<Movie | null>(null);
  const [byCategory, setByCategory] = useState<{ cat: Cat; movies: Movie[] }[]>([]);
  const [continueItems, setContinueItems] = useState<ContinueItem[]>([]);
  const [trending, setTrending] = useState<Movie[]>([]);
  const [recommended, setRecommended] = useState<Movie[]>([]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: cats }, { data: movies }, { data: hist }] = await Promise.all([
        supabase.from("categories").select("*").order("name"),
        supabase.from("movies").select("*").order("created_at", { ascending: false }),
        supabase.from("watch_history").select("movie_id, progress_seconds, duration_seconds, updated_at, completed").eq("user_id", user.id).eq("completed", false).order("updated_at", { ascending: false }).limit(10),
      ]);

      if (movies?.length) setHero((movies.find((m) => m.featured) ?? movies[0]) as Movie);

      const movieMap = new Map((movies ?? []).map((m: any) => [m.id, m]));
      if (hist) {
        const items: ContinueItem[] = hist
          .map((h: any) => {
            const m = movieMap.get(h.movie_id) as any;
            if (!m || !h.progress_seconds || h.progress_seconds < 30) return null;
            return {
              id: m.id, title: m.title,
              backdrop_url: m.backdrop_url, poster_url: m.poster_url,
              progress_seconds: h.progress_seconds, duration_seconds: h.duration_seconds,
            };
          })
          .filter(Boolean) as ContinueItem[];
        setContinueItems(items);
      }

      // trending = top views
      setTrending([...(movies ?? [])].sort((a: any, b: any) => (b.views_count ?? 0) - (a.views_count ?? 0)).slice(0, 12) as Movie[]);

      // recommended: same categories as user's watch history
      if (hist?.length && movies?.length) {
        const watchedCatIds = new Set<string>();
        const watchedIds = new Set(hist.map((h: any) => h.movie_id));
        hist.forEach((h: any) => {
          const m = movieMap.get(h.movie_id) as any;
          if (m?.category_id) watchedCatIds.add(m.category_id);
        });
        const recs = (movies as any[])
          .filter((m) => watchedCatIds.has(m.category_id) && !watchedIds.has(m.id))
          .slice(0, 12);
        setRecommended(recs as Movie[]);
      }

      if (cats && movies) {
        setByCategory(cats.map((c) => ({
          cat: c,
          movies: (movies as Movie[]).filter((m: any) => m.category_id === c.id),
        })));
      }
    })();
  }, [user]);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Film className="h-10 w-10 text-primary animate-pulse" /></div>;

  if (!user) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <Navbar />

        {/* Hero landing */}
        <section className="relative min-h-screen flex items-center justify-center px-6 pt-20 pb-16 overflow-hidden grain">
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1574267432553-4b4628081c31?w=1920&q=80')] bg-cover bg-center opacity-25 animate-ken-burns" />
          <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/85 to-background" />
          <div className="absolute -top-40 -left-40 w-[600px] h-[600px] gradient-radial-red opacity-50 blur-2xl" />
          <div className="absolute -bottom-40 -right-40 w-[700px] h-[700px] gradient-radial-red opacity-40 blur-3xl" />

          <div className="relative z-10 text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 mb-8 px-4 py-2 rounded-full bg-primary/10 ring-1 ring-primary/30 backdrop-blur-sm animate-fade-up">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs uppercase tracking-[0.3em] text-primary font-bold">Streaming nouvelle génération</span>
            </div>

            <h1 className="text-display text-7xl md:text-9xl font-bold mb-6 tracking-[0.05em] leading-none animate-fade-up delay-100">
              <span className="text-primary text-glow-red">RED</span>
              <span className="text-foreground">FLIX</span>
            </h1>

            <p className="text-serif text-2xl md:text-4xl italic text-foreground/90 mb-4 animate-fade-up delay-200">
              Le cinéma, en rouge sang.
            </p>
            <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed animate-fade-up delay-300">
              Films, séries et documentaires en illimité. Une expérience cinéma immersive, partout, tout le temps.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 animate-fade-up delay-500">
              <Button size="lg" className="gap-2 shadow-red text-base px-8 h-14 font-semibold tracking-wide uppercase" onClick={() => navigate({ to: "/auth" })}>
                <Play className="h-5 w-5 fill-current" /> Commencer
              </Button>
              <Link to="/auth" className="text-sm text-muted-foreground hover:text-primary transition tracking-wide uppercase">
                Déjà inscrit ? <span className="text-primary underline-offset-4 hover:underline">Connectez-vous</span>
              </Link>
            </div>

            {/* Stats bar */}
            <div className="grid grid-cols-3 gap-6 max-w-2xl mx-auto mt-16 pt-10 border-t border-border/40 animate-fade-up delay-500">
              {[
                { n: "10K+", l: "Films" },
                { n: "4K", l: "Qualité Ultra HD" },
                { n: "∞", l: "Visionnage illimité" },
              ].map((s) => (
                <div key={s.l}>
                  <div className="text-display text-3xl md:text-4xl text-primary font-bold">{s.n}</div>
                  <div className="text-xs uppercase tracking-widest text-muted-foreground mt-1">{s.l}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="relative px-6 py-20 max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <span className="text-xs uppercase tracking-[0.3em] text-primary font-bold">Pourquoi REDFLIX</span>
            <h2 className="text-display text-4xl md:text-5xl mt-3">Une expérience taillée pour le 7ᵉ art</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: Tv, title: "Sur tous tes écrans", desc: "TV, ordinateur, tablette, smartphone — synchronisé partout." },
              { icon: Smartphone, title: "Reprends où tu étais", desc: "Ta progression suit chaque épisode, chaque film." },
              { icon: Download, title: "Sans publicité", desc: "Le contenu, rien que le contenu. Immersion totale." },
            ].map((f) => (
              <div key={f.title} className="relative p-8 rounded-2xl gradient-card ring-1 ring-border hover:ring-primary/60 transition-all duration-500 ease-cinema hover:-translate-y-1 hover:shadow-card-hover group">
                <div className="absolute top-0 right-0 w-32 h-32 gradient-radial-red opacity-0 group-hover:opacity-60 transition-opacity duration-500 blur-2xl" />
                <div className="relative">
                  <div className="inline-flex items-center justify-center h-12 w-12 rounded-xl bg-primary/15 ring-1 ring-primary/30 text-primary mb-5">
                    <f.icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-display text-2xl mb-2 tracking-wide">{f.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Avis des spectateurs */}
        <ReviewsWall />

        {/* CTA */}
        <section className="relative px-6 py-20 max-w-4xl mx-auto text-center">
          <div className="absolute inset-0 gradient-radial-red opacity-30 blur-3xl" />
          <div className="relative">
            <h2 className="text-display text-4xl md:text-6xl mb-4 tracking-wide">Prêt pour la séance ?</h2>
            <p className="text-muted-foreground mb-8 max-w-xl mx-auto">Rejoins REDFLIX en 30 secondes. Aucun engagement.</p>
            <ul className="flex flex-wrap justify-center gap-4 mb-8 text-sm">
              {["Sans publicité", "Annulable à tout moment", "Qualité 4K"].map((t) => (
                <li key={t} className="flex items-center gap-2 text-foreground/80">
                  <Check className="h-4 w-4 text-primary" /> {t}
                </li>
              ))}
            </ul>
            <Button size="lg" className="gap-2 shadow-red text-base px-10 h-14 font-semibold tracking-wide uppercase" onClick={() => navigate({ to: "/auth" })}>
              <Play className="h-5 w-5 fill-current" /> Commencer maintenant
            </Button>
          </div>
        </section>

        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-10">
      <Navbar />
      {hero && <Hero movie={hero} />}
      <div className="-mt-24 relative z-10">
        <ContinueWatchingRow items={continueItems} />
        {recommended.length > 0 && <MovieRow title="Recommandé pour toi" movies={recommended} accent="Pour vous" />}
        <MovieRow title="Tendances" movies={trending} accent="Top de la semaine" />
        {byCategory.map(({ cat, movies }) => (
          <MovieRow key={cat.id} title={cat.name} movies={movies} accent="Catégorie" />
        ))}
      </div>
      <ReviewsWall />
      <Footer />
    </div>
  );
}
