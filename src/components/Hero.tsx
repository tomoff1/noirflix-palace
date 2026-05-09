import { Link } from "@tanstack/react-router";
import { Play, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Movie } from "./MovieRow";

export function Hero({ movie }: { movie: Movie }) {
  return (
    <div className="relative h-[70vh] md:h-[85vh] w-full overflow-hidden">
      {movie.backdrop_url && (
        <img src={movie.backdrop_url} alt={movie.title} className="absolute inset-0 w-full h-full object-cover" />
      )}
      <div className="absolute inset-0 gradient-hero" />
      <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/40 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 px-4 md:px-12 pb-16 md:pb-24 max-w-3xl">
        <h1 className="text-display text-5xl md:text-7xl font-bold mb-4 drop-shadow-lg">{movie.title}</h1>
        <p className="text-sm md:text-lg text-foreground/90 mb-6 line-clamp-3">{movie.description}</p>
        <div className="flex gap-3">
          <Button asChild size="lg" className="gap-2 shadow-red">
            <Link to="/watch/$id" params={{ id: movie.id }}>
              <Play className="h-5 w-5 fill-current" /> Lecture
            </Link>
          </Button>
          <Button asChild size="lg" variant="secondary" className="gap-2">
            <Link to="/movie/$id" params={{ id: movie.id }}>
              <Info className="h-5 w-5" /> Plus d'infos
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
