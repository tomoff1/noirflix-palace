import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/Navbar";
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
    <div className="min-h-screen pb-20">
      <Navbar />
      <div className="pt-24 px-4 md:px-12 mb-8">
        <h1 className="text-display text-4xl md:text-5xl tracking-wide flex items-center gap-3">
          <Heart className="h-8 w-8 text-primary fill-current" /> Mon espace
        </h1>
      </div>
      <MovieRow title="Mes favoris" movies={movies} />
      <MovieRow title="Continuer à regarder" movies={history} />
    </div>
  );
}
