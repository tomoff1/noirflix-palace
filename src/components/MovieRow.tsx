import { MovieCard } from "./MovieCard";

export type Movie = {
  id: string;
  title: string;
  description: string | null;
  poster_url: string | null;
  backdrop_url: string | null;
  video_url: string;
  duration_minutes: number | null;
  release_year: number | null;
  category_id?: string | null;
  views_count?: number;
  featured?: boolean;
};

export function MovieRow({ title, movies }: { title: string; movies: Movie[] }) {
  if (!movies.length) return null;
  return (
    <section className="px-4 md:px-12 mb-10">
      <h2 className="text-display text-2xl md:text-3xl mb-4 tracking-wide">{title}</h2>
      <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 -mx-4 md:-mx-12 px-4 md:px-12">
        {movies.map((m) => <MovieCard key={m.id} m={m} />)}
      </div>
    </section>
  );
}
