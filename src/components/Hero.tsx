import { Link } from "@tanstack/react-router";
import { Play, Info, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Movie } from "./MovieRow";

export function Hero({ movie }: { movie: Movie }) {
  return (
    <section className="relative h-[88vh] md:h-[92vh] w-full overflow-hidden grain">
      {/* Backdrop avec ken burns */}
      <div className="absolute inset-0">
        {movie.backdrop_url && (
          <img
            src={movie.backdrop_url}
            alt={movie.title}
            className="absolute inset-0 w-full h-full object-cover animate-ken-burns"
          />
        )}
        {/* Layered gradients cinéma */}
        <div className="absolute inset-0 gradient-hero-bottom" />
        <div className="absolute inset-0 gradient-hero-left" />
        <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-transparent to-transparent" />
        {/* Glow rouge */}
        <div className="absolute -bottom-32 -left-32 w-[600px] h-[600px] gradient-radial-red opacity-60 blur-2xl pointer-events-none" />
      </div>

      {/* Side rail "FEATURED" */}
      <div className="absolute left-4 md:left-10 top-1/2 -translate-y-1/2 hidden lg:flex flex-col items-center gap-3">
        <div className="h-24 w-px bg-gradient-to-b from-transparent to-primary" />
        <span className="text-display text-xs tracking-[0.5em] text-primary [writing-mode:vertical-rl] rotate-180">
          À LA UNE
        </span>
        <div className="h-24 w-px bg-gradient-to-t from-transparent to-primary" />
      </div>

      {/* Content */}
      <div className="absolute inset-x-0 bottom-0 px-6 md:px-14 lg:px-20 pb-16 md:pb-24 max-w-3xl">
        <div className="inline-flex items-center gap-2 mb-5 px-3 py-1.5 rounded-full bg-primary/15 ring-1 ring-primary/40 backdrop-blur-sm animate-fade-up">
          <Sparkles className="h-3 w-3 text-primary" />
          <span className="text-[10px] uppercase tracking-[0.3em] text-primary font-bold">Sélection du moment</span>
        </div>

        <h1 className="text-display text-5xl md:text-7xl lg:text-8xl font-bold mb-5 leading-[0.95] drop-shadow-2xl animate-fade-up delay-100">
          {movie.title}
        </h1>

        <div className="flex items-center gap-3 mb-5 text-sm text-foreground/80 animate-fade-up delay-200">
          {movie.release_year && (
            <span className="px-2.5 py-0.5 rounded-md ring-1 ring-border bg-background/40 backdrop-blur-sm font-medium">
              {movie.release_year}
            </span>
          )}
          {movie.duration_minutes && (
            <span className="text-muted-foreground">{Math.floor(movie.duration_minutes / 60)}h {movie.duration_minutes % 60}min</span>
          )}
          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider bg-primary/20 text-primary ring-1 ring-primary/30">HD</span>
        </div>

        <p className="text-base md:text-lg text-foreground/85 mb-8 max-w-2xl line-clamp-3 leading-relaxed animate-fade-up delay-300">
          {movie.description}
        </p>

        <div className="flex flex-wrap gap-3 animate-fade-up delay-500">
          <Button asChild size="lg" className="gap-2 shadow-red font-semibold tracking-wide uppercase text-sm h-12 px-7">
            <Link to="/watch/$id" params={{ id: movie.id }}>
              <Play className="h-5 w-5 fill-current" /> Lecture
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="secondary"
            className="gap-2 font-semibold tracking-wide uppercase text-sm h-12 px-7 bg-foreground/10 hover:bg-foreground/20 backdrop-blur-md ring-1 ring-foreground/20"
          >
            <Link to="/movie/$id" params={{ id: movie.id }}>
              <Info className="h-5 w-5" /> Plus d'infos
            </Link>
          </Button>
        </div>
      </div>

      {/* Scroll cue */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 hidden md:flex flex-col items-center gap-1.5 text-muted-foreground/60 animate-fade-in delay-500">
        <span className="text-[10px] tracking-[0.4em] uppercase">Découvrir</span>
        <div className="h-8 w-px bg-gradient-to-b from-muted-foreground/50 to-transparent" />
      </div>
    </section>
  );
}
