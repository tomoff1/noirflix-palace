import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { fetchFilms } from "@/lib/sb";
export const Route = createFileRoute("/catalogue")({ component: Catalogue });
function Catalogue() {
  const [films, setFilms] = useState<any[]>([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  useEffect(() => { setLoading(true); fetchFilms(48, page * 48).then((r) => { setFilms(r); setLoading(false); }); }, [page]);
  return (
    <main className="mx-auto max-w-7xl p-4 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Catalogue</h1>
        <Link to="/" className="text-sm opacity-70">Accueil</Link>
      </div>
      {loading && <p className="text-sm opacity-60">Chargement…</p>}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
        {films.map((f) => (
          <Link key={f.id || f.source_id} to="/film/$id" params={{ id: String(f.source_id || f.id) }} className="group">
            <div className="aspect-[2/3] rounded-lg overflow-hidden bg-neutral-800">
              {(f.poster_url || f.poster || f.thumbnail) && (<img src={f.poster_url || f.poster || f.thumbnail} alt="" loading="lazy" className="w-full h-full object-cover group-hover:opacity-80" />)}
            </div>
            <p className="mt-1 text-xs line-clamp-2">{f.title || "Sans titre"}</p>
            <p className="text-[10px] opacity-50">{[f.year, f.genre].filter(Boolean).join(" · ")}</p>
          </Link>
        ))}
      </div>
      <div className="flex gap-2 justify-center pb-10">
        <button disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="px-3 py-1 border rounded disabled:opacity-40">Précédent</button>
        <span className="px-3 py-1 text-sm opacity-60">Page {page + 1}</span>
        <button onClick={() => setPage((p) => p + 1)} className="px-3 py-1 border rounded">Suivant</button>
      </div>
    </main>
  );
}
