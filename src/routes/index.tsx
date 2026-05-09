import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { MovieRow, type Movie } from "@/components/MovieRow";
import { ContinueWatchingRow, type ContinueItem } from "@/components/ContinueWatchingRow";
import { Button } from "@/components/ui/button";
import { Play, Film } from "lucide-react";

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
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1574267432553-4b4628081c31?w=1920')] bg-cover bg-center opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/70 to-background" />
        <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-6 text-center">
          <Film className="h-16 w-16 text-primary mb-6 drop-shadow-[0_0_30px_oklch(0.55_0.22_27)]" />
          <h1 className="text-display text-6xl md:text-8xl font-bold mb-4 tracking-wider">
            <span className="text-primary">RED</span>FLIX
          </h1>
          <p className="text-lg md:text-2xl text-muted-foreground max-w-2xl mb-8">
            Films, séries et documentaires en illimité. Regardez où vous voulez, quand vous voulez.
          </p>
          <Button size="lg" className="gap-2 shadow-red text-lg px-8 py-6" onClick={() => navigate({ to: "/auth" })}>
            <Play className="h-5 w-5 fill-current" /> Commencer
          </Button>
          <p className="mt-6 text-sm text-muted-foreground">
            Déjà inscrit ? <Link to="/auth" className="text-primary hover:underline">Connectez-vous</Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20">
      <Navbar />
      {hero && <Hero movie={hero} />}
      <div className="-mt-20 relative z-10">
        <ContinueWatchingRow items={continueItems} />
        {recommended.length > 0 && <MovieRow title="Recommandé pour toi" movies={recommended} />}
        <MovieRow title="Tendances" movies={trending} />
        {byCategory.map(({ cat, movies }) => (
          <MovieRow key={cat.id} title={cat.name} movies={movies} />
        ))}
      </div>
    </div>
  );
}
