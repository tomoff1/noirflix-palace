import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Star, Quote, MessageSquare } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Review = {
  id: string;
  content: string;
  created_at: string;
  movie_id: string;
  movie_title: string;
  movie_poster: string | null;
  author_name: string;
  author_avatar: string | null;
  rating: number | null;
};

export function ReviewsWall() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data: comments } = await supabase
        .from("movie_comments")
        .select("id, content, created_at, movie_id, user_id")
        .order("created_at", { ascending: false })
        .limit(12);

      if (!comments?.length) {
        setLoading(false);
        return;
      }

      const userIds = [...new Set(comments.map((c: any) => c.user_id))];
      const movieIds = [...new Set(comments.map((c: any) => c.movie_id))];

      const [{ data: profiles }, { data: movies }, { data: ratings }] = await Promise.all([
        supabase.from("profiles").select("id, display_name, avatar_url").in("id", userIds),
        supabase.from("movies").select("id, title, poster_url").in("id", movieIds),
        supabase.from("movie_ratings").select("user_id, movie_id, rating").in("movie_id", movieIds),
      ]);

      const profileMap = new Map((profiles ?? []).map((p: any) => [p.id, p]));
      const movieMap = new Map((movies ?? []).map((m: any) => [m.id, m]));
      const ratingMap = new Map(
        (ratings ?? []).map((r: any) => [`${r.user_id}:${r.movie_id}`, r.rating]),
      );

      const enriched: Review[] = comments
        .map((c: any) => {
          const movie = movieMap.get(c.movie_id) as any;
          const profile = profileMap.get(c.user_id) as any;
          if (!movie) return null;
          return {
            id: c.id,
            content: c.content,
            created_at: c.created_at,
            movie_id: movie.id,
            movie_title: movie.title,
            movie_poster: movie.poster_url,
            author_name: profile?.display_name ?? "Spectateur",
            author_avatar: profile?.avatar_url ?? null,
            rating: (ratingMap.get(`${c.user_id}:${c.movie_id}`) as number) ?? null,
          };
        })
        .filter(Boolean) as Review[];

      setReviews(enriched);
      setLoading(false);
    })();
  }, []);

  if (loading) return null;
  if (!reviews.length) return null;

  return (
    <section className="relative px-4 md:px-10 lg:px-14 py-20 max-w-7xl mx-auto">
      <div className="absolute inset-0 gradient-radial-red opacity-20 blur-3xl pointer-events-none" />

      <div className="relative flex items-end justify-between mb-10 gap-4">
        <div>
          <span className="text-xs uppercase tracking-[0.3em] text-primary font-bold flex items-center gap-2">
            <MessageSquare className="h-3.5 w-3.5" /> La parole aux spectateurs
          </span>
          <h2 className="text-display text-4xl md:text-5xl mt-3 tracking-wide">
            Ce qu'ils en disent
          </h2>
        </div>
      </div>

      <div className="relative grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {reviews.slice(0, 6).map((r, i) => {
          const initial = (r.author_name || "S")[0].toUpperCase();
          return (
            <Link
              key={r.id}
              to="/movie/$id"
              params={{ id: r.movie_id }}
              className="group relative p-6 rounded-2xl gradient-card ring-1 ring-border/80 hover:ring-primary/60 transition-all duration-500 ease-cinema hover:-translate-y-1 hover:shadow-card-hover overflow-hidden"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <Quote className="absolute top-4 right-4 h-10 w-10 text-primary/15 group-hover:text-primary/30 transition" />

              {/* Header */}
              <div className="flex items-center gap-3 mb-4">
                <div className="h-11 w-11 rounded-full bg-gradient-to-br from-primary to-primary-deep flex items-center justify-center text-sm font-bold uppercase ring-2 ring-background overflow-hidden">
                  {r.author_avatar ? (
                    <img src={r.author_avatar} alt={r.author_name} className="h-full w-full object-cover" />
                  ) : (
                    initial
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm truncate">{r.author_name}</p>
                  <p className="text-[11px] text-muted-foreground uppercase tracking-wider">
                    {new Date(r.created_at).toLocaleDateString("fr-FR", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>
              </div>

              {/* Rating */}
              {r.rating != null && (
                <div className="flex items-center gap-0.5 mb-3">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star
                      key={idx}
                      className={`h-3.5 w-3.5 ${
                        idx < r.rating! ? "fill-primary text-primary" : "text-muted-foreground/30"
                      }`}
                    />
                  ))}
                </div>
              )}

              {/* Content */}
              <p className="text-serif italic text-foreground/90 text-[15px] leading-relaxed mb-5 line-clamp-4">
                « {r.content} »
              </p>

              {/* Movie footer */}
              <div className="flex items-center gap-3 pt-4 border-t border-border/60">
                {r.movie_poster ? (
                  <img
                    src={r.movie_poster}
                    alt={r.movie_title}
                    className="h-12 w-9 rounded object-cover ring-1 ring-border"
                  />
                ) : (
                  <div className="h-12 w-9 rounded bg-secondary" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] uppercase tracking-widest text-muted-foreground">À propos de</p>
                  <p className="text-sm font-semibold truncate group-hover:text-primary transition">
                    {r.movie_title}
                  </p>
                </div>
              </div>

              {/* Bottom red accent */}
              <div className="absolute bottom-0 left-0 right-0 h-0.5 gradient-red transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500 ease-cinema origin-left" />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
