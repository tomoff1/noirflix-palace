import { Link } from "@tanstack/react-router";
import { Play, Info } from "lucide-react";
import type { Movie } from "./MovieRow";

export function Hero({ movie }: { movie: Movie }) {
  return (
    <section className="relative h-[90vh] md:h-[94vh] w-full overflow-hidden grain scanlines">
      {/* Backdrop avec ken burns */}
      <div className="absolute inset-0">
        {movie.backdrop_url && (
          <img
            src={movie.backdrop_url}
            alt={movie.title}
            className="absolute inset-0 w-full h-full object-cover animate-ken-burns saturate-[1.05] contrast-[1.05]"
          />
        )}
        {/* Layered gradients */}
        <div className="absolute inset-0 gradient-hero-bottom" />
        <div className="absolute inset-0 gradient-hero-left" />
        <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-transparent to-transparent" />
        {/* Glow néon */}
        <div className="absolute -bottom-32 -left-32 w-[600px] h-[600px] gradient-radial-red opacity-70 blur-2xl pointer-events-none" />
        <div className="absolute -top-20 -right-20 w-[420px] h-[420px] rounded-full bg-[oklch(0.86_0.18_200/0.18)] blur-3xl pointer-events-none" />
      </div>

      {/* Mono ticker top */}
      <div className="absolute top-0 left-0 right-0 z-10 border-b border-border/40 bg-background/40 backdrop-blur-sm overflow-hidden hidden md:block">
        <div className="flex whitespace-nowrap text-mono text-[10px] tracking-[0.3em] py-1.5 text-foreground/60 animate-marquee">
          {Array.from({ length: 2 }).map((_, k) => (
            <div key={k} className="flex shrink-0">
              {[
                "// REDFLIX // STREAMING SYSTEM v2.4",
                "● LIVE",
                "FRAME RATE 24FPS",
                "RES 4K HDR",
                "AUDIO DOLBY ATMOS",
                "SIGNAL · STABLE",
                "CATALOG · INDEXED",
                "// SEC : ENCRYPTED",
              ].map((t, i) => (
                <span key={i} className="px-6 inline-flex items-center gap-3">
                  <span className={i === 1 ? "text-primary text-glow-red" : ""}>{t}</span>
                  <span className="text-cyan-neon">×</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Side rail "FEATURED" */}
      <div className="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 hidden lg:flex flex-col items-center gap-3">
        <div className="h-24 w-px bg-gradient-to-b from-transparent to-cyan-neon" style={{ background: "linear-gradient(180deg, transparent, var(--neon-cyan))" }} />
        <span className="text-mono text-[10px] tracking-[0.5em] text-cyan-neon [writing-mode:vertical-rl] rotate-180">
          ► FEATURED // 001
        </span>
        <div className="h-24 w-px" style={{ background: "linear-gradient(0deg, transparent, var(--neon-cyan))" }} />
      </div>

      {/* Right meta panel */}
      <div className="absolute right-6 md:right-10 top-24 md:top-32 hidden md:flex flex-col items-end gap-2 z-10">
        <div className="text-mono text-[10px] tracking-[0.3em] text-foreground/50">
          // ID_{movie.id.slice(0, 8).toUpperCase()}
        </div>
        <div className="text-mono text-[10px] tracking-[0.3em] text-cyan-neon">
          STATUS · ONLINE
        </div>
      </div>

      {/* Content */}
      <div className="absolute inset-x-0 bottom-0 px-6 md:px-14 lg:px-20 pb-16 md:pb-24 max-w-4xl">
        <div className="inline-flex items-center gap-2 mb-6 animate-fade-up">
          <span className="tag-cyber text-cyan-neon">
            <span className="h-1.5 w-1.5 bg-cyan-neon" /> NOW STREAMING
          </span>
          {movie.release_year && (
            <span className="tag-cyber text-foreground/70">
              {movie.release_year}
            </span>
          )}
          <span className="tag-cyber text-primary">4K · HDR</span>
        </div>

        <h1 className="text-display text-5xl md:text-7xl lg:text-[7.5rem] font-bold mb-5 leading-[0.88] tracking-[-0.04em] animate-fade-up delay-100 uppercase">
          {movie.title}
        </h1>

        <div className="flex items-center gap-4 mb-6 text-mono text-[11px] tracking-[0.25em] text-foreground/60 uppercase animate-fade-up delay-200">
          <span>► PLAY</span>
          {movie.duration_minutes && (
            <>
              <span className="text-foreground/30">·</span>
              <span>{Math.floor(movie.duration_minutes / 60)}H{String(movie.duration_minutes % 60).padStart(2, "0")}</span>
            </>
          )}
          <span className="text-foreground/30">·</span>
          <span className="text-cyan-neon">SIGNAL OK</span>
        </div>

        <p className="text-base md:text-lg text-foreground/80 mb-9 max-w-2xl line-clamp-3 leading-relaxed animate-fade-up delay-300">
          {movie.description}
        </p>

        <div className="flex flex-wrap gap-3 animate-fade-up delay-500">
          <Link
            to="/watch/$id"
            params={{ id: movie.id }}
            className="group inline-flex items-center gap-3 h-12 px-7 bg-primary text-primary-foreground font-display font-bold uppercase text-sm tracking-[0.18em] hover:translate-x-[-3px] hover:translate-y-[-3px] hover:shadow-[6px_6px_0_0_var(--neon-cyan)] transition-all duration-200 ease-cinema border border-primary"
          >
            <Play className="h-4 w-4 fill-current" /> Lecture
          </Link>
          <Link
            to="/movie/$id"
            params={{ id: movie.id }}
            className="group inline-flex items-center gap-3 h-12 px-7 bg-transparent text-foreground border border-foreground/30 hover:border-cyan-neon hover:text-cyan-neon font-display font-bold uppercase text-sm tracking-[0.18em] transition-colors duration-200"
          >
            <Info className="h-4 w-4" /> Plus d'infos
          </Link>
        </div>
      </div>

      {/* Bottom corner crosshairs */}
      <div className="absolute bottom-6 right-6 hidden md:flex items-center gap-2 text-mono text-[10px] tracking-[0.4em] text-foreground/40">
        <div className="h-3 w-3 border border-cyan-neon" />
        <span>SCROLL · DOWN</span>
      </div>
    </section>
  );
}
