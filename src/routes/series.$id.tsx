import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { useServerFn } from "@tanstack/react-start";
import { importSeriesEpisodes } from "@/lib/iptv-import.functions";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Play, Download as DLIcon, Tv2 } from "lucide-react";
import { SmartVideoPlayer } from "@/components/SmartVideoPlayer";

export const Route = createFileRoute("/series/$id")({
  component: SerieDetail,
});

type Serie = {
  id: string;
  title: string;
  cover_url: string | null;
  plot: string | null;
  genre: string | null;
  release_year: number | null;
};
type Episode = {
  id: string;
  season: number;
  episode: number;
  title: string | null;
  video_url: string;
  thumbnail_url: string | null;
};

function SerieDetail() {
  const { id } = Route.useParams();
  const { isAdmin } = useAuth();
  const [serie, setSerie] = useState<Serie | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [current, setCurrent] = useState<Episode | null>(null);
  const importEps = useServerFn(importSeriesEpisodes);

  const mediaSrc = (url: string) => `/api/public/video-proxy?u=${encodeURIComponent(url)}`;

  const load = async () => {
    setLoading(true);
    const [{ data: s }, { data: eps }] = await Promise.all([
      supabase.from("series").select("*").eq("id", id).maybeSingle(),
      supabase
        .from("series_episodes")
        .select("id, season, episode, title, video_url, thumbnail_url")
        .eq("series_id", id)
        .order("season")
        .order("episode"),
    ]);
    setSerie(s as Serie);
    setEpisodes((eps as Episode[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleImport = async () => {
    setImporting(true);
    try {
      const res = await importEps({ data: { seriesId: id } });
      toast.success(`${res.episodesAdded} épisodes importés`);
      await load();
    } catch (e: any) {
      toast.error(e?.message || "Erreur import");
    } finally {
      setImporting(false);
    }
  };

  const seasons = Array.from(new Set(episodes.map((e) => e.season))).sort(
    (a, b) => a - b
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto px-4 pt-24">Chargement…</main>
      </div>
    );
  }
  if (!serie) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto px-4 pt-24">Série introuvable</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 pt-24 pb-16">
        <div className="flex flex-col md:flex-row gap-6 mb-8">
          <div className="w-48 shrink-0 aspect-[2/3] rounded-xl overflow-hidden bg-muted">
            {serie.cover_url ? (
              <img src={serie.cover_url} alt={serie.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Tv2 className="h-10 w-10 text-muted-foreground" />
              </div>
            )}
          </div>
          <div className="flex-1">
            <h1 className="text-3xl font-bold mb-2">{serie.title}</h1>
            <div className="text-sm text-muted-foreground mb-4">
              {serie.release_year} {serie.genre && `· ${serie.genre}`}
            </div>
            {serie.plot && <p className="text-sm leading-relaxed mb-4">{serie.plot}</p>}
            {episodes.length === 0 && isAdmin && (
              <Button onClick={handleImport} disabled={importing}>
                <DLIcon className="h-4 w-4 mr-2" />
                {importing ? "Import en cours…" : "Importer les épisodes"}
              </Button>
            )}
          </div>
        </div>

        {current && (
          <div className="mb-8 rounded-2xl overflow-hidden border border-border bg-card">
            <div className="aspect-video bg-black">
              <SmartVideoPlayer key={current.id} src={mediaSrc(current.video_url)} className="w-full h-full" />
            </div>
            <div className="p-4 flex items-center justify-between">
              <div className="font-semibold">
                S{current.season}E{current.episode} — {current.title}
              </div>
              <button onClick={() => setCurrent(null)} className="text-sm text-muted-foreground">
                Fermer
              </button>
            </div>
          </div>
        )}

        {episodes.length === 0 ? (
          <div className="text-muted-foreground">
            Aucun épisode. {isAdmin ? "Clique sur 'Importer les épisodes' ci-dessus." : "Reviens plus tard."}
          </div>
        ) : (
          seasons.map((season) => (
            <div key={season} className="mb-8">
              <h2 className="text-xl font-semibold mb-3">Saison {season}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {episodes
                  .filter((e) => e.season === season)
                  .map((ep) => (
                    <button
                      key={ep.id}
                      onClick={() => {
                        setCurrent(ep);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="flex gap-3 rounded-lg border border-border bg-card p-3 hover:border-primary transition text-left"
                    >
                      <div className="w-24 aspect-video bg-muted rounded shrink-0 overflow-hidden">
                        {ep.thumbnail_url ? (
                          <img src={ep.thumbnail_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Play className="h-5 w-5 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs text-muted-foreground">
                          S{ep.season}E{ep.episode}
                        </div>
                        <div className="text-sm font-medium line-clamp-2">{ep.title}</div>
                      </div>
                    </button>
                  ))}
              </div>
            </div>
          ))
        )}
      </main>
    </div>
  );
}
