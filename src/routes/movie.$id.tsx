import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MovieCard } from "@/components/MovieCard";
import { StarRating } from "@/components/StarRating";
import { CommentsAISummary } from "@/components/CommentsAISummary";
import { Play, Heart, Eye, Trash2, ArrowLeft, Film } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/movie/$id")({
  component: MoviePage,
});

function MoviePage() {
  const { id } = Route.useParams();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [movie, setMovie] = useState<any>(null);
  const [similar, setSimilar] = useState<any[]>([]);
  const [isFav, setIsFav] = useState(false);
  const [myRating, setMyRating] = useState(0);
  const [avg, setAvg] = useState<{ avg: number; count: number }>({ avg: 0, count: 0 });
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) { navigate({ to: "/auth" }); return; }
    load();
  }, [id, user, loading]);

  const load = async () => {
    const { data: m } = await supabase.from("movies").select("*, categories(name)").eq("id", id).maybeSingle();
    setMovie(m);
    if (m?.category_id) {
      const { data: sim } = await supabase.from("movies").select("*").eq("category_id", m.category_id).neq("id", id).limit(12);
      setSimilar(sim ?? []);
    }
    const { data: fav } = await supabase.from("favorites").select("id").eq("user_id", user!.id).eq("movie_id", id).maybeSingle();
    setIsFav(!!fav);
    const { data: r } = await supabase.from("movie_ratings").select("rating").eq("user_id", user!.id).eq("movie_id", id).maybeSingle();
    setMyRating(r?.rating ?? 0);
    const { data: agg } = await supabase.rpc("movie_rating_avg", { _movie_id: id });
    if (agg && agg[0]) setAvg({ avg: Number(agg[0].avg_rating ?? 0), count: Number(agg[0].count ?? 0) });
    const { data: cs } = await supabase
      .from("movie_comments")
      .select("*, profiles(display_name, avatar_url)")
      .eq("movie_id", id)
      .order("created_at", { ascending: false })
      .limit(100);
    setComments(cs ?? []);
  };

  const toggleFav = async () => {
    if (!user) return;
    if (isFav) {
      await supabase.from("favorites").delete().eq("user_id", user.id).eq("movie_id", id);
      setIsFav(false);
    } else {
      await supabase.from("favorites").insert({ user_id: user.id, movie_id: id });
      setIsFav(true);
    }
  };

  const rate = async (n: number) => {
    if (!user) return;
    setMyRating(n);
    const { error } = await supabase.from("movie_ratings").upsert(
      { user_id: user.id, movie_id: id, rating: n, updated_at: new Date().toISOString() },
      { onConflict: "user_id,movie_id" },
    );
    if (error) return toast.error(error.message);
    toast.success("Note enregistrée");
    const { data: agg } = await supabase.rpc("movie_rating_avg", { _movie_id: id });
    if (agg && agg[0]) setAvg({ avg: Number(agg[0].avg_rating ?? 0), count: Number(agg[0].count ?? 0) });
  };

  const addComment = async () => {
    if (!user || !newComment.trim()) return;
    setPosting(true);
    const { error } = await supabase.from("movie_comments").insert({
      user_id: user.id, movie_id: id, content: newComment.trim(),
    });
    setPosting(false);
    if (error) return toast.error(error.message);
    setNewComment("");
    load();
  };

  const deleteComment = async (cid: string) => {
    await supabase.from("movie_comments").delete().eq("id", cid);
    load();
  };

  if (!movie) return <div className="min-h-screen flex items-center justify-center"><Film className="h-10 w-10 text-primary animate-pulse" /></div>;

  return (
    <div className="min-h-screen pb-20">
      <Navbar />

      {/* Cinematic backdrop */}
      <div className="relative h-[70vh] md:h-[85vh] w-full overflow-hidden grain">
        {movie.backdrop_url && (
          <img
            src={movie.backdrop_url}
            alt={movie.title}
            className="absolute inset-0 w-full h-full object-cover animate-ken-burns"
          />
        )}
        <div className="absolute inset-0 gradient-hero-bottom" />
        <div className="absolute inset-0 gradient-hero-left" />
        <div className="absolute -bottom-40 -left-40 w-[600px] h-[600px] gradient-radial-red opacity-50 blur-2xl pointer-events-none" />

        <div className="absolute top-20 left-4 md:left-12 z-10">
          <Button asChild variant="secondary" size="sm" className="gap-2 backdrop-blur bg-foreground/10 ring-1 ring-foreground/20 hover:bg-foreground/20">
            <Link to="/"><ArrowLeft className="h-4 w-4" /> Accueil</Link>
          </Button>
        </div>

        <div className="absolute bottom-0 left-0 right-0 px-4 md:px-12 lg:px-16 pb-12 md:pb-16 max-w-5xl">
          {movie.categories?.name && (
            <div className="inline-flex items-center gap-2 mb-4 px-3 py-1.5 rounded-full bg-primary/15 ring-1 ring-primary/40 backdrop-blur-sm animate-fade-up">
              <span className="text-[10px] uppercase tracking-[0.3em] text-primary font-bold">{movie.categories.name}</span>
            </div>
          )}
          <h1 className="text-display text-5xl md:text-7xl lg:text-8xl font-bold mb-4 leading-[0.95] drop-shadow-2xl animate-fade-up delay-100">
            {movie.title}
          </h1>
          <div className="flex flex-wrap gap-3 text-sm mb-6 items-center animate-fade-up delay-200">
            {movie.release_year && (
              <span className="px-2.5 py-0.5 rounded-md ring-1 ring-border bg-background/40 backdrop-blur-sm font-medium">{movie.release_year}</span>
            )}
            {movie.duration_minutes && (
              <span className="text-muted-foreground">{Math.floor(movie.duration_minutes / 60)}h {movie.duration_minutes % 60}min</span>
            )}
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider bg-primary/20 text-primary ring-1 ring-primary/30">HD</span>
            <span className="flex items-center gap-1 text-muted-foreground"><Eye className="h-3.5 w-3.5" /> {movie.views_count ?? 0}</span>
            {avg.count > 0 && (
              <span className="flex items-center gap-1 text-yellow-400 font-semibold">★ {avg.avg} <span className="text-muted-foreground font-normal">({avg.count})</span></span>
            )}
          </div>
          <div className="flex gap-3 flex-wrap animate-fade-up delay-300">
            <Button asChild size="lg" className="gap-2 shadow-red font-semibold tracking-wide uppercase text-sm h-12 px-7">
              <Link to="/watch/$id" params={{ id: movie.id }}><Play className="h-5 w-5 fill-current" /> Lecture</Link>
            </Button>
            <Button
              onClick={toggleFav}
              size="lg"
              variant="secondary"
              className={`gap-2 font-semibold tracking-wide uppercase text-sm h-12 px-7 backdrop-blur-md ring-1 ${
                isFav ? "bg-primary/20 ring-primary/40 text-primary" : "bg-foreground/10 ring-foreground/20 hover:bg-foreground/20"
              }`}
            >
              <Heart className={`h-5 w-5 ${isFav ? "fill-current" : ""}`} /> {isFav ? "Dans les favoris" : "Ajouter aux favoris"}
            </Button>
          </div>
        </div>
      </div>

      <div className="px-4 md:px-12 max-w-4xl">
        <p className="text-foreground/80 leading-relaxed mb-8">{movie.description}</p>

        <div className="mb-10 p-5 rounded-lg gradient-card ring-1 ring-border">
          <h3 className="text-display text-xl mb-3">Ta note</h3>
          <StarRating value={myRating} onChange={rate} size={32} />
          {avg.count > 0 && <p className="text-sm text-muted-foreground mt-2">Moyenne : {avg.avg}/5 sur {avg.count} note{avg.count > 1 ? "s" : ""}</p>}
        </div>

        <div className="mb-10">
          <h3 className="text-display text-2xl mb-4">Commentaires ({comments.length})</h3>
          <CommentsAISummary movieId={id} count={comments.length} />
          <div className="flex gap-2 mb-4">
            <Textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Ton avis sur ce film..."
              maxLength={2000}
              rows={3}
            />
          </div>
          <Button onClick={addComment} disabled={posting || !newComment.trim()} className="mb-6">Publier</Button>
          <div className="space-y-3">
            {comments.map((c) => (
              <div key={c.id} className="p-4 rounded-lg bg-secondary/40 ring-1 ring-border">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {c.profiles?.avatar_url ? (
                      <img src={c.profiles.avatar_url} className="h-8 w-8 rounded-full" alt="" />
                    ) : (
                      <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-xs">
                        {(c.profiles?.display_name ?? "?")[0]?.toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="text-sm font-semibold">{c.profiles?.display_name ?? "Anonyme"}</div>
                      <div className="text-xs text-muted-foreground">{new Date(c.created_at).toLocaleString("fr-FR")}</div>
                    </div>
                  </div>
                  {c.user_id === user?.id && (
                    <Button size="icon" variant="ghost" onClick={() => deleteComment(c.id)}>
                      <Trash2 className="h-4 w-4 text-primary" />
                    </Button>
                  )}
                </div>
                <p className="text-sm whitespace-pre-wrap">{c.content}</p>
              </div>
            ))}
            {comments.length === 0 && <p className="text-sm text-muted-foreground">Sois le premier à commenter.</p>}
          </div>
        </div>
      </div>

      {similar.length > 0 && (
        <div className="px-4 md:px-12 mt-4">
          <h2 className="text-display text-2xl md:text-3xl mb-4">Films similaires</h2>
          <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 -mx-4 md:-mx-12 px-4 md:px-12">
            {similar.map((m) => <MovieCard key={m.id} m={m} />)}
          </div>
        </div>
      )}
    </div>
  );
}
