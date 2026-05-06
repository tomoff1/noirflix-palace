import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Navbar } from "@/components/Navbar";
import { MovieRow, type Movie } from "@/components/MovieRow";

export const Route = createFileRoute("/browse")({
  component: Browse,
});

type Cat = { id: string; name: string };

function Browse() {
  const [data, setData] = useState<{ cat: Cat; movies: Movie[] }[]>([]);
  useEffect(() => {
    (async () => {
      const { data: cats } = await supabase.from("categories").select("*").order("name");
      const { data: movies } = await supabase.from("movies").select("*");
      if (cats && movies) {
        setData(cats.map((c) => ({ cat: c, movies: (movies as any[]).filter((m) => m.category_id === c.id) })));
      }
    })();
  }, []);
  return (
    <div className="min-h-screen pb-20">
      <Navbar />
      <div className="pt-24 px-4 md:px-12 mb-8">
        <h1 className="text-display text-4xl md:text-5xl tracking-wide">Catalogue</h1>
      </div>
      {data.map(({ cat, movies }) => <MovieRow key={cat.id} title={cat.name} movies={movies} />)}
    </div>
  );
}
