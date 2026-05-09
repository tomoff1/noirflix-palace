import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";

export type ContinueItem = {
  id: string;
  title: string;
  backdrop_url: string | null;
  poster_url: string | null;
  progress_seconds: number;
  duration_seconds: number | null;
};

export function ContinueWatchingRow({ items }: { items: ContinueItem[] }) {
  if (!items.length) return null;
  return (
    <section className="px-4 md:px-10 lg:px-14 mb-12">
      <div className="flex items-center gap-3 mb-4">
        <div className="h-7 w-1 gradient-red rounded-full" />
        <div>
          <span className="block text-[10px] uppercase tracking-[0.3em] text-primary/80 mb-0.5">Reprendre</span>
          <h2 className="text-display text-2xl md:text-3xl tracking-wide">Continuer à regarder</h2>
        </div>
      </div>
      <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-3 -mx-4 md:-mx-10 lg:-mx-14 px-4 md:px-10 lg:px-14">
        {items.map((m) => {
          const pct = m.duration_seconds ? Math.min(100, Math.round((m.progress_seconds / m.duration_seconds) * 100)) : 5;
          const remaining = m.duration_seconds ? Math.max(0, Math.round((m.duration_seconds - m.progress_seconds) / 60)) : null;
          return (
            <Link
              key={m.id}
              to="/watch/$id"
              params={{ id: m.id }}
              className="group relative flex-shrink-0 w-72 md:w-[22rem] aspect-video rounded-xl overflow-hidden ring-1 ring-border shadow-card transition-all duration-500 ease-cinema hover:-translate-y-1 hover:shadow-card-hover hover:ring-primary"
            >
              {m.backdrop_url || m.poster_url ? (
                <img
                  src={m.backdrop_url ?? m.poster_url ?? ""}
                  alt={m.title}
                  className="w-full h-full object-cover transition-transform duration-700 ease-cinema group-hover:scale-110"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-full bg-secondary" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />

              {/* Centered play on hover */}
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                <div className="h-14 w-14 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-red red-pulse">
                  <Play className="h-6 w-6 fill-current ml-0.5" />
                </div>
              </div>

              <div className="absolute bottom-0 left-0 right-0 p-4">
                <h3 className="text-sm md:text-base font-bold line-clamp-1 mb-2">{m.title}</h3>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-1 bg-white/20 rounded-full overflow-hidden">
                    <div className="h-full gradient-red shadow-red-glow" style={{ width: `${pct}%` }} />
                  </div>
                  {remaining !== null && (
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium shrink-0">
                      {remaining} min restantes
                    </span>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
