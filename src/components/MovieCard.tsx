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
      className="group relative flex-shrink-0 w-36 md:w-48 lg:w-52 aspect-[2/3] rounded-2xl overflow-hidden border border-white/5 bg-white/5 transition-all duration-500 ease-cinema hover:-translate-y-1 hover:border-white/20 hover:shadow-card-hover"
    >
      {m.poster_url ? (
        <img
          src={m.poster_url}
          alt={m.title}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover transition-transform duration-700 ease-cinema group-hover:scale-[1.06]"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-muted-foreground p-3 text-center text-sm font-semibold">
          {m.title}
        </div>
      )}

      {/* Year pill */}
      {m.release_year && (
        <span className="absolute top-2 right-2 tag bg-black/60 backdrop-blur-md text-white/90 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          {m.release_year}
        </span>
      )}

      {/* Bottom gradient + title + play */}
      <div className="absolute inset-x-0 bottom-0 p-3 pt-12 bg-gradient-to-t from-black/95 via-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-between gap-2">
        <h3 className="text-sm md:text-base font-bold line-clamp-2 leading-tight text-white">
          {m.title}
        </h3>
        <span className="shrink-0 inline-flex items-center justify-center h-9 w-9 rounded-full gradient-cyber text-white shadow-pink-glow">
          <Play className="h-4 w-4 fill-current" />
        </span>
      </div>

      {/* Bottom accent bar */}
      <div className="absolute bottom-0 left-0 right-0 h-[2px] gradient-cyber transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500 ease-cinema origin-left" />
    </Link>
  );
}
