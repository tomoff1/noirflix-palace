import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MovieRow } from "@/components/MovieRow";
import { StarRating } from "@/components/StarRating";
import { CommentsAISummary } from "@/components/CommentsAISummary";
import { TrailerModal, extractYouTubeId } from "@/components/TrailerModal";
import { WatchlistPicker } from "@/components/WatchlistPicker";
import { Play, Heart, Eye, Trash2, ArrowLeft, Film, Youtube } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/movie/$id")({
  component: MoviePage,
});

function MoviePage() {
  const { id } = Route.useParams();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [movie, setMovie] = useState<any>(null);
  const [cast, setCast] = useState<any[]>([]);
  const [similar, setSimilar] = useState<any[]>([]);
  const [isFav, setIsFav] = useState(false);
  const [myRating, setMyRating] = useState(0);
  const [avg, setAvg] = useState<{ avg: number; count: number }>({ avg: 0, count: 0 });
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [posting, setPosting] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) { navigate({ to: "/auth" }); return; }
    load();
  }, [id, user, loading]);

  const load = async () => {
    const { data: m } = await supabase.from("movies").select("*, categories(name)").eq("id", id).maybeSingle();
    setMovie(m);
    const { data: cst } = await supabase.from("movie_cast").select("*").eq("movie_id", id).order("position");
    setCast(cst ?? []);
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
          <div className="flex flex-wrap gap-2 text-sm mb-6 items-center animate-fade-up delay-200">
            {movie.release_year && (
              <span className="px-2.5 py-0.5 rounded-md ring-1 ring-border bg-background/40 backdrop-blur-sm font-medium">{movie.release_year}</span>
            )}
            {movie.duration_minutes && (
              <span className="px-2.5 py-0.5 rounded-md ring-1 ring-border bg-background/40 backdrop-blur-sm text-muted-foreground">⏱ {Math.floor(movie.duration_minutes / 60)}h {movie.duration_minutes % 60}min</span>
            )}
            {movie.quality && (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider bg-primary/20 text-primary ring-1 ring-primary/30">{movie.quality}</span>
            )}
            {movie.original_language && (
              <span className="px-2.5 py-0.5 rounded-md ring-1 ring-border bg-background/40 backdrop-blur-sm text-xs">{movie.original_language}</span>
            )}
            <span className="px-2.5 py-0.5 rounded-md ring-1 ring-border bg-background/40 backdrop-blur-sm text-xs">🇫🇷 VF / FR</span>
            <span className="flex items-center gap-1 text-muted-foreground"><Eye className="h-3.5 w-3.5" /> {movie.views_count ?? 0}</span>
            {avg.count > 0 && (
              <span className="flex items-center gap-1 text-yellow-400 font-semibold">★ {avg.avg} <span className="text-muted-foreground font-normal">({avg.count})</span></span>
            )}
          </div>
          <div className="flex gap-3 flex-wrap animate-fade-up delay-300">
            <Button asChild size="lg" className="gap-2 shadow-red font-semibold tracking-wide uppercase text-sm h-12 px-7">
              <Link to="/watch/$id" params={{ id: movie.id }}><Play className="h-5 w-5 fill-current" /> Lecture</Link>
            </Button>
            {extractYouTubeId(movie.trailer_youtube_id) && (
              <Button onClick={() => setTrailerOpen(true)} size="lg" variant="secondary" className="gap-2 font-semibold tracking-wide uppercase text-sm h-12 px-7 backdrop-blur-md ring-1 bg-foreground/10 ring-foreground/20 hover:bg-foreground/20">
                <Youtube className="h-5 w-5" /> Bande-annonce
              </Button>
            )}
            <Button
              onClick={toggleFav}
              size="lg"
              variant="secondary"
              className={`gap-2 font-semibold tracking-wide uppercase text-sm h-12 px-7 backdrop-blur-md ring-1 ${
                isFav ? "bg-primary/20 ring-primary/40 text-primary" : "bg-foreground/10 ring-foreground/20 hover:bg-foreground/20"
              }`}
            >
              <Heart className={`h-5 w-5 ${isFav ? "fill-current" : ""}`} /> {isFav ? "Favori" : "Favori"}
            </Button>
            <WatchlistPicker movieId={movie.id} />
          </div>
        </div>
      </div>
      <TrailerModal youtubeId={extractYouTubeId(movie.trailer_youtube_id)} open={trailerOpen} onOpenChange={setTrailerOpen} />

      <div className="px-4 md:px-12 lg:px-16 max-w-5xl">
        {(movie.original_title || movie.original_language) && (
          <div className="mb-6 mt-4 text-sm text-muted-foreground">
            {movie.original_title && (<>Titre original : <span className="text-foreground font-medium">{movie.original_title}</span></>)}
          </div>
        )}

        <p className="text-serif text-lg md:text-xl italic text-foreground/80 leading-relaxed mb-6 mt-2 max-w-3xl">
          {movie.description}
        </p>

        {/* Infos détaillées style Game2Move */}
        <div className="mb-10 grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          {movie.serial_number != null && (
            <div className="p-3 rounded-xl gradient-card ring-1 ring-border">
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">ID interne</div>
              <div className="font-bold">#{movie.serial_number}</div>
            </div>
          )}
          {movie.file_size_gb != null && (
            <div className="p-3 rounded-xl gradient-card ring-1 ring-border">
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Poids du fichier</div>
              <div className="font-bold">{Number(movie.file_size_gb).toFixed(2)} Go</div>
            </div>
          )}
          {movie.quality && (
            <div className="p-3 rounded-xl gradient-card ring-1 ring-border">
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Qualité</div>
              <div className="font-bold text-primary">{movie.quality}</div>
            </div>
          )}
          <div className="p-3 rounded-xl gradient-card ring-1 ring-border">
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">Ajouté le</div>
            <div className="font-bold">{new Date(movie.created_at).toLocaleDateString("fr-FR")}</div>
          </div>
        </div>

        {/* Distribution principale */}
        {cast.length > 0 && (
          <div className="mb-12 p-6 rounded-2xl gradient-card ring-1 ring-border shadow-card">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-6 w-1 gradient-red rounded-full" />
              <h3 className="text-display text-2xl tracking-wide">Distribution principale</h3>
            </div>
            <p className="text-xs text-muted-foreground mb-5">{cast.length} acteur{cast.length > 1 ? "s" : ""} principal{cast.length > 1 ? "aux" : ""}.</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {cast.map((a) => (
                <div key={a.id} className="flex items-center gap-3 p-3 rounded-xl bg-background/40 ring-1 ring-border hover:ring-primary/50 transition">
                  {a.photo_url ? (
                    <img src={a.photo_url} alt={a.actor_name} className="h-12 w-12 rounded-full object-cover ring-2 ring-border flex-shrink-0" />
                  ) : (
                    <div className="h-12 w-12 rounded-full bg-gradient-to-br from-primary to-primary-deep flex items-center justify-center text-sm font-bold ring-2 ring-background flex-shrink-0">
                      {a.actor_name[0]?.toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">{a.actor_name}</div>
                    {a.role_name && <div className="text-xs text-muted-foreground truncate">Rôle : {a.role_name}</div>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mb-12 p-6 rounded-2xl gradient-card ring-1 ring-border shadow-card">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-6 w-1 gradient-red rounded-full" />
            <h3 className="text-display text-2xl tracking-wide">Ta note</h3>
          </div>
          <StarRating value={myRating} onChange={rate} size={36} />
          {avg.count > 0 && (
            <p className="text-sm text-muted-foreground mt-3">
              Moyenne <span className="text-yellow-400 font-semibold">★ {avg.avg}/5</span> sur {avg.count} note{avg.count > 1 ? "s" : ""}
            </p>
          )}
        </div>

        <div className="mb-12">
          <div className="flex items-center gap-3 mb-5">
            <div className="h-6 w-1 gradient-red rounded-full" />
            <h3 className="text-display text-2xl md:text-3xl tracking-wide">Commentaires <span className="text-muted-foreground">({comments.length})</span></h3>
          </div>
          <CommentsAISummary movieId={id} count={comments.length} />
          <div className="flex flex-col gap-3 mb-6">
            <Textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Partage ton avis sur ce film…"
              maxLength={2000}
              rows={3}
              className="bg-card/60 backdrop-blur ring-1 ring-border focus-visible:ring-primary resize-none"
            />
            <div className="flex justify-end">
              <Button onClick={addComment} disabled={posting || !newComment.trim()} className="shadow-red font-semibold uppercase tracking-wide text-xs">
                Publier
              </Button>
            </div>
          </div>
          <div className="space-y-3">
            {comments.map((c) => (
              <div key={c.id} className="p-5 rounded-xl gradient-card ring-1 ring-border hover:ring-primary/40 transition">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    {c.profiles?.avatar_url ? (
                      <img src={c.profiles.avatar_url} className="h-10 w-10 rounded-full ring-2 ring-border" alt="" />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary to-primary-deep flex items-center justify-center text-sm font-bold ring-2 ring-background">
                        {(c.profiles?.display_name ?? "?")[0]?.toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="text-sm font-semibold">{c.profiles?.display_name ?? "Anonyme"}</div>
                      <div className="text-xs text-muted-foreground">{new Date(c.created_at).toLocaleString("fr-FR")}</div>
                    </div>
                  </div>
                  {c.user_id === user?.id && (
                    <Button size="icon" variant="ghost" onClick={() => deleteComment(c.id)} className="hover:bg-primary/15 hover:text-primary">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">{c.content}</p>
              </div>
            ))}
            {comments.length === 0 && (
              <p className="text-sm text-muted-foreground italic text-center py-8">
                Sois le premier à donner ton avis sur ce film.
              </p>
            )}
          </div>
        </div>
      </div>

      {similar.length > 0 && (
        <div className="mt-8">
          <MovieRow title="Films similaires" movies={similar} accent="À découvrir aussi" />
        </div>
      )}
    </div>
  );
}
