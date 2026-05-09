import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Navbar } from "@/components/Navbar";
import { MovieCard } from "@/components/MovieCard";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search } from "lucide-react";

export const Route = createFileRoute("/browse")({
  component: Browse,
});

function Browse() {
  const [cats, setCats] = useState<any[]>([]);
  const [movies, setMovies] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [year, setYear] = useState("all");
  const [sort, setSort] = useState("recent");

  useEffect(() => {
    (async () => {
      const { data: c } = await supabase.from("categories").select("*").order("name");
      const { data: m } = await supabase.from("movies").select("*");
      setCats(c ?? []); setMovies(m ?? []);
    })();
  }, []);

  const years = useMemo(() => {
    const set = new Set<number>();
    movies.forEach((m) => m.release_year && set.add(m.release_year));
    return Array.from(set).sort((a, b) => b - a);
  }, [movies]);

  const filtered = useMemo(() => {
    let r = movies.filter((m) => {
      if (cat !== "all" && m.category_id !== cat) return false;
      if (year !== "all" && String(m.release_year) !== year) return false;
      if (q && !m.title.toLowerCase().includes(q.toLowerCase()) && !(m.description ?? "").toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
    if (sort === "recent") r = r.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
    if (sort === "popular") r = r.sort((a, b) => (b.views_count ?? 0) - (a.views_count ?? 0));
    if (sort === "title") r = r.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "year") r = r.sort((a, b) => (b.release_year ?? 0) - (a.release_year ?? 0));
    return r;
  }, [movies, q, cat, year, sort]);

  return (
    <div className="min-h-screen pb-20">
      <Navbar />
      <div className="pt-24 px-4 md:px-12">
        <h1 className="text-display text-4xl md:text-5xl tracking-wide mb-6">Catalogue</h1>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-8">
          <div className="relative md:col-span-2">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder="Rechercher un film..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select value={cat} onValueChange={setCat}>
            <SelectTrigger><SelectValue placeholder="Catégorie" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes catégories</SelectItem>
              {cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger><SelectValue placeholder="Année" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes années</SelectItem>
              {years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Plus récents</SelectItem>
              <SelectItem value="popular">Plus vus</SelectItem>
              <SelectItem value="title">Titre A-Z</SelectItem>
              <SelectItem value="year">Année ↓</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <p className="text-sm text-muted-foreground mb-4">{filtered.length} film{filtered.length > 1 ? "s" : ""}</p>

        {filtered.length === 0 ? (
          <p className="text-muted-foreground py-20 text-center">Aucun film ne correspond à ces filtres.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {filtered.map((m) => <MovieCard key={m.id} m={m} />)}
          </div>
        )}
      </div>
    </div>
  );
}
