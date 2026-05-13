import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { PillNavbar } from "@/components/PillNavbar";
import { Footer } from "@/components/Footer";
import { MovieCard } from "@/components/MovieCard";
import { ArrowLeft, Globe, Lock, X } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/mes-listes/$id")({
  component: ListDetailPage,
});

function ListDetailPage() {
  const { id } = Route.useParams();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [list, setList] = useState<any>(null);
  const [movies, setMovies] = useState<any[]>([]);

  useEffect(() => { if (!loading) load(); }, [id, loading]);

  const load = async () => {
    const { data: l } = await supabase.from("watchlists").select("*").eq("id", id).maybeSingle();
    if (!l) { toast.error("Liste introuvable"); navigate({ to: "/mes-listes" }); return; }
    setList(l);
    const { data: items } = await supabase.from("watchlist_items").select("movie_id, added_at, movies(*)").eq("watchlist_id", id).order("added_at", { ascending: false });
    setMovies((items ?? []).map((i: any) => i.movies).filter(Boolean));
  };

  const removeMovie = async (mId: string) => {
    await supabase.from("watchlist_items").delete().eq("watchlist_id", id).eq("movie_id", mId);
    load();
  };

  if (!list) return <div className="min-h-screen flex items-center justify-center text-white/60">Chargement…</div>;
  const isOwner = user?.id === list.user_id;

  return (
    <div className="min-h-screen pb-20">
      <PillNavbar />
      <div className="pt-28 px-4 md:px-6 max-w-6xl mx-auto">
        <Link to="/mes-listes" className="inline-flex items-center gap-1 text-sm text-white/60 hover:text-white mb-4">
          <ArrowLeft className="h-4 w-4" /> Mes listes
        </Link>
        <div className="flex items-center gap-4 mb-8">
          <span className="text-5xl">{list.emoji ?? "⭐"}</span>
          <div>
            <h1 className="text-3xl md:text-4xl font-bold">{list.name}</h1>
            <div className="text-sm text-white/60 inline-flex items-center gap-1 mt-1">
              {list.is_public ? <><Globe className="h-3 w-3" /> Publique</> : <><Lock className="h-3 w-3" /> Privée</>}
              <span>· {movies.length} film{movies.length > 1 ? "s" : ""}</span>
            </div>
          </div>
        </div>

        {movies.length === 0 ? (
          <p className="text-white/60 text-center py-12">Liste vide. Ajoute des films depuis leur fiche !</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {movies.map((m) => (
              <div key={m.id} className="relative group">
                <MovieCard movie={m} />
                {isOwner && (
                  <button
                    onClick={() => removeMovie(m.id)}
                    className="absolute top-2 right-2 z-10 h-8 w-8 rounded-full bg-black/70 text-white opacity-0 group-hover:opacity-100 transition flex items-center justify-center hover:bg-red-500"
                    aria-label="Retirer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
