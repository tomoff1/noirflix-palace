import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Navbar } from "@/components/Navbar";
import { Input } from "@/components/ui/input";
import { Search, Tv2 } from "lucide-react";

export const Route = createFileRoute("/series")({
  component: SeriesPage,
  head: () => ({
    meta: [
      { title: "Séries — NoirFlix" },
      { name: "description", content: "Toutes les séries disponibles sur NoirFlix." },
    ],
  }),
});

type Serie = {
  id: string;
  title: string;
  cover_url: string | null;
  genre: string | null;
  category: string | null;
  release_year: number | null;
};

function SeriesPage() {
  const [series, setSeries] = useState<Serie[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("series")
        .select("id, title, cover_url, genre, category, release_year")
        .order("created_at", { ascending: false })
        .limit(1000);
      setSeries((data as Serie[]) || []);
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(
    () =>
      series.filter((s) =>
        q ? s.title.toLowerCase().includes(q.toLowerCase()) : true
      ),
    [series, q]
  );

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 pt-24 pb-16">
        <div className="flex items-center gap-3 mb-6">
          <Tv2 className="h-7 w-7 text-primary" />
          <h1 className="text-3xl font-bold">Séries</h1>
          <span className="text-sm text-muted-foreground">{series.length}</span>
        </div>

        <div className="relative mb-6 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Rechercher une série…"
            className="pl-9"
          />
        </div>

        {loading ? (
          <div className="text-muted-foreground">Chargement…</div>
        ) : filtered.length === 0 ? (
          <div className="text-muted-foreground">
            Aucune série. Lance un import depuis l'admin → onglet Import IPTV.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {filtered.map((s) => (
              <Link
                key={s.id}
                to="/series/$id"
                params={{ id: s.id }}
                className="group"
              >
                <div className="aspect-[2/3] rounded-xl overflow-hidden bg-muted border border-border group-hover:border-primary transition">
                  {s.cover_url ? (
                    <img
                      src={s.cover_url}
                      alt={s.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      <Tv2 className="h-10 w-10" />
                    </div>
                  )}
                </div>
                <div className="mt-2 text-sm font-medium line-clamp-2">{s.title}</div>
                {s.release_year && (
                  <div className="text-xs text-muted-foreground">{s.release_year}</div>
                )}
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
