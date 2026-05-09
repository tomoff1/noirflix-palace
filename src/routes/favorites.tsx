import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { MovieRow, type Movie } from "@/components/MovieRow";
import { Heart } from "lucide-react";

export const Route = createFileRoute("/favorites")({ component: Favs });

function Favs() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [movies, setMovies] = useState<Movie[]>([]);
  const [history, setHistory] = useState<Movie[]>([]);

  useEffect(() => {
    if (loading) return;
    if (!user) { navigate({ to: "/auth" }); return; }
    (async () => {
      const { data: favs } = await supabase.from("favorites").select("movie_id").eq("user_id", user.id);
      const ids = (favs ?? []).map((f) => f.movie_id);
      if (ids.length) {
        const { data } = await supabase.from("movies").select("*").in("id", ids);
        setMovies((data as any) ?? []);
      }
      const { data: hist } = await supabase.from("watch_history").select("movie_id, updated_at").eq("user_id", user.id).order("updated_at", { ascending: false }).limit(20);
      const hids = (hist ?? []).map((h) => h.movie_id);
      if (hids.length) {
        const { data } = await supabase.from("movies").select("*").in("id", hids);
        const map = new Map((data as any[] ?? []).map((m) => [m.id, m]));
        setHistory(hids.map((i) => map.get(i)).filter(Boolean) as Movie[]);
      }
    })();
  }, [user, loading]);

  return (
    <div className="min-h-screen pb-10">
      <Navbar />
      <div className="pt-28 px-4 md:px-10 lg:px-14 max-w-7xl mx-auto mb-10">
        <div className="flex items-end gap-3 mb-2">
          <div className="h-9 w-1.5 gradient-red rounded-full" />
          <span className="text-[10px] uppercase tracking-[0.3em] text-primary/80">Personnel</span>
        </div>
        <h1 className="text-display text-5xl md:text-6xl tracking-wide flex items-center gap-4">
          <Heart className="h-10 w-10 text-primary fill-current animate-pulse" /> Mon espace
        </h1>
        <p className="text-muted-foreground mt-3">Tes coups de cœur et ce que tu as déjà regardé.</p>
      </div>
      <MovieRow title="Mes favoris" movies={movies} accent="Coups de cœur" />
      <MovieRow title="Mon historique" movies={history} accent="Récemment regardé" />
      <Footer />
    </div>
  );
}
