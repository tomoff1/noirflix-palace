import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";

export type Movie = {
  id: string;
  title: string;
  description: string | null;
  poster_url: string | null;
  backdrop_url: string | null;
  video_url: string;
  duration_minutes: number | null;
  release_year: number | null;
};

export function MovieRow({ title, movies }: { title: string; movies: Movie[] }) {
  if (!movies.length) return null;
  return (
    <section className="px-4 md:px-12 mb-10">
      <h2 className="text-display text-2xl md:text-3xl mb-4 tracking-wide">{title}</h2>
      <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 -mx-4 md:-mx-12 px-4 md:px-12">
        {movies.map((m) => (
          <Link
            key={m.id}
            to="/watch/$id"
            params={{ id: m.id }}
            className="group relative flex-shrink-0 w-44 md:w-56 aspect-[2/3] rounded-md overflow-hidden gradient-card shadow-card hover:scale-105 hover:z-10 transition-all duration-300 ring-1 ring-border hover:ring-primary"
          >
            {m.poster_url ? (
              <img src={m.poster_url} alt={m.title} className="w-full h-full object-cover" loading="lazy" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground">{m.title}</div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3">
              <div className="flex items-center gap-2 mb-1">
                <div className="rounded-full bg-primary p-2"><Play className="h-3 w-3 fill-current" /></div>
                <span className="text-xs text-muted-foreground">{m.release_year}</span>
              </div>
              <h3 className="text-sm font-semibold line-clamp-2">{m.title}</h3>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
