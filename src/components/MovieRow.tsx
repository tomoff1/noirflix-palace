import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { MovieCard } from "./MovieCard";

export type Movie = {
  id: string;
  title: string;
  description: string | null;
  poster_url: string | null;
  backdrop_url: string | null;
  video_url: string;
  duration_minutes: number | null;
  release_year: number | null;
  category_id?: string | null;
  views_count?: number;
  featured?: boolean;
};

export function MovieRow({ title, movies, accent }: { title: string; movies: Movie[]; accent?: string }) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (!movies.length) return null;

  const scroll = (dir: -1 | 1) => {
    if (!scrollerRef.current) return;
    scrollerRef.current.scrollBy({ left: dir * scrollerRef.current.clientWidth * 0.85, behavior: "smooth" });
  };

  return (
    <section className="px-4 md:px-10 lg:px-14 mb-12 group/row">
      <div className="flex items-end justify-between mb-5 gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="h-10 w-1 bg-primary shrink-0" />
          <div className="min-w-0">
            {accent && (
              <span className="block text-mono text-[10px] uppercase tracking-[0.4em] text-cyan-neon mb-1">
                ► {accent}
              </span>
            )}
            <h2 className="text-display text-2xl md:text-4xl uppercase tracking-tight truncate">
              {title}
            </h2>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-1 opacity-60 group-hover/row:opacity-100 transition-opacity shrink-0">
          <button
            onClick={() => scroll(-1)}
            aria-label="Précédent"
            className="h-10 w-10 inline-flex items-center justify-center border border-border hover:border-cyan-neon hover:text-cyan-neon transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => scroll(1)}
            aria-label="Suivant"
            className="h-10 w-10 inline-flex items-center justify-center border border-border hover:border-cyan-neon hover:text-cyan-neon transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="flex gap-3 md:gap-4 overflow-x-auto scrollbar-hide pb-3 -mx-4 md:-mx-10 lg:-mx-14 px-4 md:px-10 lg:px-14 scroll-smooth"
        style={{ scrollPaddingLeft: "1rem" }}
      >
        {movies.map((m) => <MovieCard key={m.id} m={m} />)}
      </div>
    </section>
  );
}
