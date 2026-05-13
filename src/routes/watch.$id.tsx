import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Film, Heart, Eye } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/watch/$id")({
  component: Watch,
});

type Movie = {
  id: string; title: string; description: string | null; video_url: string;
  backdrop_url: string | null; release_year: number | null; duration_minutes: number | null;
  views_count: number;
};

function Watch() {
  const { id } = Route.useParams();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [movie, setMovie] = useState<Movie | null>(null);
  const [isFav, setIsFav] = useState(false);
  const [accessToken, setAccessToken] = useState<string>("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastSavedRef = useRef(0);
  const viewedRef = useRef(false);

  useEffect(() => {
    if (loading) return;
    if (!user) { navigate({ to: "/auth" }); return; }
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setAccessToken(session?.access_token ?? "");
      const { data } = await supabase.from("movies").select("*").eq("id", id).maybeSingle();
      setMovie(data as any);
      const { data: fav } = await supabase.from("favorites").select("id").eq("user_id", user.id).eq("movie_id", id).maybeSingle();
      setIsFav(!!fav);
      const { data: hist } = await supabase.from("watch_history").select("progress_seconds").eq("user_id", user.id).eq("movie_id", id).maybeSingle();
      if (hist?.progress_seconds && videoRef.current) {
        videoRef.current.currentTime = hist.progress_seconds;
      }
    })();
  }, [id, user, loading]);

  const toggleFav = async () => {
    if (!user || !movie) return;
    if (isFav) {
      await supabase.from("favorites").delete().eq("user_id", user.id).eq("movie_id", movie.id);
      setIsFav(false);
      toast.success("Retiré des favoris");
    } else {
      await supabase.from("favorites").insert({ user_id: user.id, movie_id: movie.id });
      setIsFav(true);
      toast.success("Ajouté aux favoris");
    }
  };

  const onTimeUpdate = async () => {
    if (!videoRef.current || !user || !movie) return;
    const t = Math.floor(videoRef.current.currentTime);
    const d = Math.floor(videoRef.current.duration || 0);
    if (!viewedRef.current && t > 10) {
      viewedRef.current = true;
      await supabase.rpc("increment_movie_view", { _movie_id: movie.id });
    }
    if (t - lastSavedRef.current >= 10) {
      lastSavedRef.current = t;
      await supabase.from("watch_history").upsert({
        user_id: user.id, movie_id: movie.id,
        progress_seconds: t, duration_seconds: d || null,
        completed: d > 0 && t / d > 0.9, updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,movie_id" });
    }
  };

  if (!movie) return <div className="min-h-screen flex items-center justify-center"><Film className="h-10 w-10 text-primary animate-pulse" /></div>;

  return (
    <div className="min-h-screen bg-black">
      <div className="absolute top-3 left-3 z-50" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <Button asChild variant="secondary" size="sm" className="gap-2 pill backdrop-blur-md bg-black/50 hover:bg-black/70 border border-white/10">
          <Link to="/"><ArrowLeft className="h-4 w-4" /> Retour</Link>
        </Button>
      </div>
      <div className="w-full aspect-video max-h-[100svh] bg-black flex items-center justify-center">
        {movie.video_url.startsWith("chunked://") && !accessToken ? (
          <Film className="h-10 w-10 text-primary animate-pulse" />
        ) : (
          <video
            ref={videoRef}
            src={movie.video_url.startsWith("chunked://") ? `/api/public/video/${movie.id}?t=${encodeURIComponent(accessToken)}` : movie.video_url}
            controls
            autoPlay
            playsInline
            preload="metadata"
            crossOrigin="anonymous"
            onTimeUpdate={onTimeUpdate}
            onError={() => toast.error("Lecture impossible. Essaie de recharger ou change de réseau.")}
            poster={movie.backdrop_url ?? undefined}
            className="w-full h-full"
          />
        )}
      </div>
      <div className="px-4 md:px-12 py-8 max-w-4xl">
        <div className="flex items-start justify-between gap-4 mb-2">
          <h1 className="text-display text-4xl md:text-5xl">{movie.title}</h1>
          <Button variant={isFav ? "default" : "secondary"} size="sm" onClick={toggleFav} className="gap-2 shrink-0">
            <Heart className={`h-4 w-4 ${isFav ? "fill-current" : ""}`} />
            {isFav ? "Favori" : "Favori"}
          </Button>
        </div>
        <div className="flex gap-3 text-sm text-muted-foreground mb-4 items-center">
          {movie.release_year && <span>{movie.release_year}</span>}
          {movie.duration_minutes && <span>{movie.duration_minutes} min</span>}
          <span className="flex items-center gap-1"><Eye className="h-3 w-3" /> {movie.views_count ?? 0}</span>
        </div>
        <p className="text-foreground/80 leading-relaxed">{movie.description}</p>
      </div>
    </div>
  );
}
