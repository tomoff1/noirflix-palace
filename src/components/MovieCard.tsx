import { Link } from "@tanstack/react-router";
import { Play, Info } from "lucide-react";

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
      className="group relative flex-shrink-0 w-40 md:w-52 lg:w-56 aspect-[2/3] rounded-lg overflow-hidden gradient-card shadow-card ring-1 ring-border/80 transition-all duration-500 ease-cinema hover:scale-[1.06] hover:-translate-y-1 hover:z-20 hover:shadow-card-hover"
    >
      {/* Poster */}
      {m.poster_url ? (
        <img
          src={m.poster_url}
          alt={m.title}
          className="w-full h-full object-cover transition-transform duration-700 ease-cinema group-hover:scale-105"
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-muted-foreground p-3 text-center text-sm">
          {m.title}
        </div>
      )}

      {/* Top right year badge */}
      {m.release_year && (
        <div className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-background/70 backdrop-blur text-[10px] font-bold tracking-wider opacity-0 group-hover:opacity-100 transition duration-300">
          {m.release_year}
        </div>
      )}

      {/* HD badge */}
      <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wider bg-primary/90 text-primary-foreground opacity-0 group-hover:opacity-100 transition duration-300 delay-75">
        HD
      </div>

      {/* Hover overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex flex-col justify-end p-3">
        <h3 className="text-sm md:text-base font-bold line-clamp-2 mb-2.5 leading-tight">{m.title}</h3>
        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground shadow-red transition-transform duration-300 group-hover:scale-110">
            <Play className="h-3.5 w-3.5 fill-current" />
          </span>
          <span className="inline-flex items-center justify-center h-8 w-8 rounded-full bg-foreground/10 backdrop-blur ring-1 ring-foreground/20 hover:bg-foreground/20 transition">
            <Info className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>

      {/* Bottom red accent line */}
      <div className="absolute bottom-0 left-0 right-0 h-0.5 gradient-red transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500 ease-cinema origin-left" />
    </Link>
  );
}
