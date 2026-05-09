import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";

export type MovieCardData = {
  id: string;
  title: string;
  poster_url: string | null;
  release_year: number | null;
};

export function MovieCard({ m }: { m: MovieCardData }) {
  return (
    <Link
      to="/movie/$id"
      params={{ id: m.id }}
      className="group relative flex-shrink-0 w-40 md:w-52 lg:w-56 aspect-[2/3] gradient-card border border-border overflow-hidden transition-all duration-300 ease-cinema hover:-translate-x-[3px] hover:-translate-y-[3px] hover:border-primary hover:shadow-[6px_6px_0_0_var(--primary)]"
    >
      {/* Poster */}
      {m.poster_url ? (
        <img
          src={m.poster_url}
          alt={m.title}
          className="w-full h-full object-cover transition-transform duration-700 ease-cinema group-hover:scale-[1.04]"
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-muted-foreground p-3 text-center text-sm text-mono uppercase tracking-widest">
          {m.title}
        </div>
      )}

      {/* Top corner badges */}
      <div className="absolute top-2 left-2 right-2 flex items-start justify-between pointer-events-none">
        <span className="tag-cyber bg-background/80 backdrop-blur-sm text-cyan-neon opacity-0 group-hover:opacity-100 transition duration-300">
          ► HD
        </span>
        {m.release_year && (
          <span className="tag-cyber bg-background/80 backdrop-blur-sm text-foreground/80 opacity-0 group-hover:opacity-100 transition duration-300 delay-75">
            {m.release_year}
          </span>
        )}
      </div>

      {/* Hover overlay bottom */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background via-background/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-400 p-3 pt-10 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <div className="text-mono text-[9px] tracking-[0.3em] text-cyan-neon mb-1">► PLAY_FILM</div>
          <h3 className="text-display text-sm md:text-base font-bold uppercase line-clamp-2 leading-tight tracking-tight">
            {m.title}
          </h3>
        </div>
        <span className="shrink-0 inline-flex items-center justify-center h-9 w-9 bg-primary text-primary-foreground border border-primary group-hover:shadow-[3px_3px_0_0_var(--neon-cyan)] transition-all duration-200">
          <Play className="h-3.5 w-3.5 fill-current" />
        </span>
      </div>

      {/* Bottom accent bar */}
      <div className="absolute bottom-0 left-0 right-0 h-[3px] gradient-cyber transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500 ease-cinema origin-left" />
    </Link>
  );
}
