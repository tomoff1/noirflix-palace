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
    <section className="px-4 md:px-12 mb-10">
      <h2 className="text-display text-2xl md:text-3xl mb-4 tracking-wide">Continuer à regarder</h2>
      <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 -mx-4 md:-mx-12 px-4 md:px-12">
        {items.map((m) => {
          const pct = m.duration_seconds ? Math.min(100, Math.round((m.progress_seconds / m.duration_seconds) * 100)) : 5;
          return (
            <Link
              key={m.id}
              to="/watch/$id"
              params={{ id: m.id }}
              className="group relative flex-shrink-0 w-72 md:w-80 aspect-video rounded-md overflow-hidden ring-1 ring-border hover:ring-primary transition-all"
            >
              {m.backdrop_url || m.poster_url ? (
                <img src={m.backdrop_url ?? m.poster_url ?? ""} alt={m.title} className="w-full h-full object-cover" loading="lazy" />
              ) : (
                <div className="w-full h-full bg-secondary" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-3">
                <div className="flex items-center gap-2 mb-2">
                  <div className="rounded-full bg-primary p-2 group-hover:scale-110 transition"><Play className="h-3 w-3 fill-current" /></div>
                  <h3 className="text-sm font-semibold line-clamp-1">{m.title}</h3>
                </div>
                <div className="h-1 bg-white/20 rounded-full overflow-hidden">
                  <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
