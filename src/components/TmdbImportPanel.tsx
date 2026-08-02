import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Search, Sparkles, Wand2, Download } from "lucide-react";
import {
  discoverTmdb,
  enrichExistingMovies,
  importTmdbMovies,
  searchTmdb,
} from "@/lib/tmdb.functions";

type Result = {
  tmdbId: number;
  title: string;
  originalTitle: string | null;
  overview: string | null;
  posterUrl: string | null;
  year: number | null;
  rating: number | null;
};

export function TmdbImportPanel() {
  const doSearch = useServerFn(searchTmdb);
  const doDiscover = useServerFn(discoverTmdb);
  const doImport = useServerFn(importTmdbMovies);
  const doEnrich = useServerFn(enrichExistingMovies);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [videoUrls, setVideoUrls] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [enriching, setEnriching] = useState(false);

  const run = async (fn: () => Promise<{ results: Result[] }>) => {
    setLoading(true);
    try {
      const data = await fn();
      setResults(data.results);
      if (!data.results.length) toast.info("Aucun résultat");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const importOne = async (item: Result, metadataOnly: boolean) => {
    setBusyId(item.tmdbId);
    try {
      const report = await doImport({
        data: {
          items: [{ tmdbId: item.tmdbId, videoUrl: videoUrls[item.tmdbId] ?? null }],
          mode: metadataOnly ? "metadata_only" : "create",
        },
      });
      if (report.errors.length) toast.error(report.errors[0]);
      else if (report.imported) toast.success(`${item.title} ajouté au catalogue`);
      else if (report.updated) toast.success(`${item.title} mis à jour`);
      else toast.info("Rien à faire (film absent du catalogue)");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass rounded-2xl p-4 md:p-5 space-y-4">
        <div>
          <h3 className="font-semibold flex items-center gap-2">
            <Sparkles className="h-4 w-4" /> Import de métadonnées TMDB
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Cherche un film, récupère affiche, synopsis, année, durée, genre, casting et bande-annonce.
            Ajoute ta propre source vidéo pour créer la fiche.
          </p>
        </div>

        <form
          className="flex flex-col sm:flex-row gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => doSearch({ data: { query, page: 1 } }));
          }}
        >
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Titre du film…"
            className="flex-1"
          />
          <Button type="submit" disabled={loading} className="gap-2">
            <Search className="h-4 w-4" /> Chercher
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={loading}
            onClick={() => run(() => doDiscover({ data: { kind: "popular", page: 1 } }))}
          >
            Populaires
          </Button>
        </form>
      </div>

      <div className="glass rounded-2xl p-4 md:p-5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div>
          <h3 className="font-semibold flex items-center gap-2">
            <Wand2 className="h-4 w-4" /> Enrichir le catalogue existant
          </h3>
          <p className="text-sm text-muted-foreground">
            Complète automatiquement les films sans affiche ou sans synopsis.
          </p>
        </div>
        <Button
          variant="secondary"
          disabled={enriching}
          onClick={async () => {
            setEnriching(true);
            try {
              const r = await doEnrich({ data: { limit: 25 } });
              toast.success(`${r.updated} film(s) enrichi(s), ${r.notFound} introuvable(s)`);
            } catch (e) {
              toast.error((e as Error).message);
            } finally {
              setEnriching(false);
            }
          }}
        >
          {enriching ? "Enrichissement…" : "Enrichir 25 films"}
        </Button>
      </div>

      {loading && <div className="text-sm text-muted-foreground">Chargement…</div>}

      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {results.map((r) => (
          <article key={r.tmdbId} className="glass rounded-2xl overflow-hidden flex flex-col">
            <div className="flex gap-3 p-3">
              {r.posterUrl ? (
                <img
                  src={r.posterUrl}
                  alt={`Affiche de ${r.title}`}
                  loading="lazy"
                  className="w-20 h-30 object-cover rounded-lg shrink-0"
                />
              ) : (
                <div className="w-20 h-30 rounded-lg bg-white/5 shrink-0" />
              )}
              <div className="min-w-0">
                <h4 className="font-semibold leading-tight truncate">{r.title}</h4>
                <p className="text-xs text-muted-foreground">
                  {r.year ?? "—"} {r.rating ? `· ★ ${r.rating.toFixed(1)}` : ""}
                </p>
                <p className="text-xs text-muted-foreground line-clamp-3 mt-1">{r.overview}</p>
              </div>
            </div>
            <div className="p-3 pt-0 mt-auto space-y-2">
              <Label className="text-xs" htmlFor={`url-${r.tmdbId}`}>
                Ta source vidéo (URL)
              </Label>
              <Input
                id={`url-${r.tmdbId}`}
                value={videoUrls[r.tmdbId] ?? ""}
                onChange={(e) => setVideoUrls((v) => ({ ...v, [r.tmdbId]: e.target.value }))}
                placeholder="https://…"
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  className="flex-1 gap-1"
                  disabled={busyId === r.tmdbId}
                  onClick={() => importOne(r, false)}
                >
                  <Download className="h-3.5 w-3.5" /> Ajouter
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={busyId === r.tmdbId}
                  onClick={() => importOne(r, true)}
                >
                  Màj métadonnées
                </Button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
