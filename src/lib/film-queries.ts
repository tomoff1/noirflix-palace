import { supabase } from "@/integrations/supabase/client";
import { FILMS_PAGE_SIZE, toFilm, type Film, type MovieRow } from "@/lib/films";

export type CatalogueFilters = { q: string; genre: string; sort: "asc" | "desc" };
export type Genre = { name: string; slug: string };

const COLUMNS = "id,title,poster_url,release_year,category_id,description,duration_minutes";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");

export async function fetchFilmsPage(filters: CatalogueFilters, page: number): Promise<Film[]> {
  const from = page * FILMS_PAGE_SIZE;
  const select = filters.genre ? `${COLUMNS},categories!inner(name,slug)` : `${COLUMNS},categories(name)`;
  let query = supabase.from("movies").select(select);
  if (filters.genre) query = query.eq("categories.slug", filters.genre);
  if (filters.q) query = query.ilike("title", `%${escapeLike(filters.q)}%`);
  const { data, error } = await query
    .order("release_year", { ascending: filters.sort === "asc", nullsFirst: false })
    .order("id", { ascending: true })
    .range(from, from + FILMS_PAGE_SIZE - 1);
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as MovieRow[]).map(toFilm);
}

/** Genres réellement présents dans le catalogue. */
export async function fetchGenres(): Promise<Genre[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("name,slug,movies!inner(id)")
    .order("name", { ascending: true })
    .limit(1, { referencedTable: "movies" });
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as Genre[]).map((g) => ({ name: g.name, slug: g.slug }));
}

export async function fetchFilm(id: string): Promise<Film | null> {
  if (!UUID_RE.test(id)) return null;
  const { data, error } = await supabase
    .from("movies")
    .select(`${COLUMNS},categories(name)`)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toFilm(data as unknown as MovieRow) : null;
}

export async function fetchRelatedFilms(film: Pick<Film, "id" | "categoryId">): Promise<Film[]> {
  if (!film.categoryId) return [];
  const { data, error } = await supabase
    .from("movies")
    .select(`${COLUMNS},categories(name)`)
    .eq("category_id", film.categoryId)
    .neq("id", film.id)
    .order("release_year", { ascending: false, nullsFirst: false })
    .order("id", { ascending: true })
    .limit(12);
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as MovieRow[]).map(toFilm);
}

/** Lien de la vidéo : lisible uniquement par un membre connecté. */
export async function fetchStreamUrl(id: string): Promise<string | null> {
  const { data, error } = await supabase.from("movies").select("video_url").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data?.video_url ?? null;
}
