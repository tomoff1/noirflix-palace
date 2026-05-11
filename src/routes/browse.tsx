import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { MovieCard } from "@/components/MovieCard";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search } from "lucide-react";

export const Route = createFileRoute("/browse")({
  validateSearch: z.object({ q: z.string().optional() }),
  component: Browse,
});

function Browse() {
  const sp = Route.useSearch();
  const [cats, setCats] = useState<any[]>([]);
  const [movies, setMovies] = useState<any[]>([]);
  const [q, setQ] = useState(sp.q ?? "");
  const [cat, setCat] = useState("all");
  const [year, setYear] = useState("all");
  const [quality, setQuality] = useState("all");
  const [sort, setSort] = useState("recent");

  useEffect(() => { if (sp.q !== undefined) setQ(sp.q); }, [sp.q]);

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

  const qualities = useMemo(() => {
    const set = new Set<string>();
    movies.forEach((m) => m.quality && set.add(m.quality));
    return Array.from(set).sort();
  }, [movies]);

  const filtered = useMemo(() => {
    let r = movies.filter((m) => {
      if (cat !== "all" && m.category_id !== cat) return false;
      if (year !== "all" && String(m.release_year) !== year) return false;
      if (quality !== "all" && m.quality !== quality) return false;
      if (q) {
        const needle = q.toLowerCase();
        const hay = `${m.title ?? ""} ${m.original_title ?? ""} ${m.description ?? ""}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    if (sort === "recent") r = r.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
    if (sort === "popular") r = r.sort((a, b) => (b.views_count ?? 0) - (a.views_count ?? 0));
    if (sort === "title") r = r.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "year") r = r.sort((a, b) => (b.release_year ?? 0) - (a.release_year ?? 0));
    return r;
  }, [movies, q, cat, year, quality, sort]);

  const reset = () => { setQ(""); setCat("all"); setYear("all"); setQuality("all"); setSort("recent"); };

  return (
    <div className="min-h-screen pb-10">
      <Navbar />
      <div className="pt-28 px-4 md:px-10 lg:px-14 max-w-7xl mx-auto">
        <div className="flex items-end gap-3 mb-2">
          <div className="h-9 w-1.5 gradient-red rounded-full" />
          <span className="text-[10px] uppercase tracking-[0.3em] text-primary/80">Explorer</span>
        </div>
        <h1 className="text-display text-5xl md:text-6xl tracking-wide mb-8">Catalogue</h1>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-3 mb-4">
          <div className="relative md:col-span-2">
            <Search className="h-4 w-4 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-11 h-11 bg-card/60 backdrop-blur ring-1 ring-border focus-visible:ring-primary"
              placeholder="Titre du film ou titre original…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <Select value={cat} onValueChange={setCat}>
            <SelectTrigger className="h-11 bg-card/60 backdrop-blur"><SelectValue placeholder="Genre" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les genres</SelectItem>
              {cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger className="h-11 bg-card/60 backdrop-blur"><SelectValue placeholder="Année" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes les années</SelectItem>
              {years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={quality} onValueChange={setQuality}>
            <SelectTrigger className="h-11 bg-card/60 backdrop-blur"><SelectValue placeholder="Qualité" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes les qualités</SelectItem>
              {qualities.length === 0 && <SelectItem value="__none" disabled>Aucune qualité renseignée</SelectItem>}
              {qualities.map((qq) => <SelectItem key={qq} value={qq}>{qq}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="h-11 bg-card/60 backdrop-blur"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Plus récents</SelectItem>
              <SelectItem value="popular">Plus vus</SelectItem>
              <SelectItem value="title">Titre A-Z</SelectItem>
              <SelectItem value="year">Année ↓</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-3 mb-6">
          <button onClick={reset} className="text-xs text-muted-foreground hover:text-primary underline-offset-4 hover:underline">↺ Réinitialiser les filtres</button>
        </div>

        <p className="text-xs uppercase tracking-widest text-muted-foreground mb-5">
          <span className="text-primary font-bold">{filtered.length}</span> film{filtered.length > 1 ? "s" : ""}
        </p>

        {filtered.length === 0 ? (
          <div className="py-32 text-center">
            <p className="text-display text-3xl text-muted-foreground/60 mb-2">Aucun résultat</p>
            <p className="text-sm text-muted-foreground">Essaie d'autres mots-clés ou filtres.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 md:gap-4">
            {filtered.map((m) => <MovieCard key={m.id} m={m} />)}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
