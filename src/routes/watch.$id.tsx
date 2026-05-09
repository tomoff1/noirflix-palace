import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Film } from "lucide-react";

export const Route = createFileRoute("/watch/$id")({
  component: Watch,
});

type Movie = {
  id: string; title: string; description: string | null; video_url: string;
  backdrop_url: string | null; release_year: number | null; duration_minutes: number | null;
};

function Watch() {
  const { id } = Route.useParams();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [movie, setMovie] = useState<Movie | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) { navigate({ to: "/auth" }); return; }
    supabase.from("movies").select("*").eq("id", id).maybeSingle().then(({ data }) => setMovie(data as any));
  }, [id, user, loading]);

  if (!movie) return <div className="min-h-screen flex items-center justify-center"><Film className="h-10 w-10 text-primary animate-pulse" /></div>;

  return (
    <div className="min-h-screen bg-black">
      <div className="absolute top-4 left-4 z-50">
        <Button asChild variant="secondary" size="sm" className="gap-2">
          <Link to="/"><ArrowLeft className="h-4 w-4" /> Retour</Link>
        </Button>
      </div>
      <div className="w-full aspect-video max-h-[80vh] bg-black flex items-center justify-center">
        <video
          src={movie.video_url.startsWith("chunked://") ? `/api/public/video/${movie.id}` : movie.video_url}
          controls
          autoPlay
          poster={movie.backdrop_url ?? undefined}
          className="w-full h-full"
        />
      </div>
      <div className="px-4 md:px-12 py-8 max-w-4xl">
        <h1 className="text-display text-4xl md:text-5xl mb-2">{movie.title}</h1>
        <div className="flex gap-3 text-sm text-muted-foreground mb-4">
          {movie.release_year && <span>{movie.release_year}</span>}
          {movie.duration_minutes && <span>{movie.duration_minutes} min</span>}
        </div>
        <p className="text-foreground/80 leading-relaxed">{movie.description}</p>
      </div>
    </div>
  );
}
