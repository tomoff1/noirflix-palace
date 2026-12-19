import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { StreamPlayer } from "@/components/StreamPlayer";
import { fetchFilm } from "@/lib/sb";
export const Route = createFileRoute("/film/$id")({ component: FilmPage });
function FilmPage() {
  const { id } = Route.useParams();
  const [f, setF] = useState<any>(null);
  const [done, setDone] = useState(false);
  useEffect(() => { fetchFilm(id).then((r) => { setF(r); setDone(true); }); }, [id]);
  if (!done) return <main className="p-8 text-sm opacity-60">Chargement…</main>;
  if (!f) return <main className="p-8">Film introuvable.</main>;
  const poster = f.poster_url || f.poster || f.thumbnail;
  const ready = f.video_url && f.video_url !== "pending" && f.video_url !== "";
  return (
    <main className="mx-auto max-w-5xl p-4 space-y-4">
      <h1 className="text-2xl font-bold">{f.title || "Sans titre"}</h1>
      <p className="text-xs opacity-50">{[f.year, f.genre, f.duration].filter(Boolean).join(" · ")}</p>
      {ready ? <StreamPlayer src={f.video_url} poster={poster} /> : <p className="text-sm opacity-60">Flux en cours de résolution, réessaie plus tard.</p>}
      {f.description && <p className="text-sm opacity-70 whitespace-pre-line">{f.description}</p>}
    </main>
  );
}
