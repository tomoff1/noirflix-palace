import { supabaseAdmin } from "@/integrations/supabase/client.server";

const TMDB_BASE = "https://api.themoviedb.org/3";
const IMG = (path: string | null | undefined, size: string) =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : null;

type TmdbSearchResult = {
  id: number;
  title: string;
  original_title?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  vote_average?: number;
};

type TmdbDetails = TmdbSearchResult & {
  runtime?: number | null;
  original_language?: string;
  genres?: { id: number; name: string }[];
  credits?: {
    cast?: { name: string; character?: string; profile_path?: string | null; order?: number }[];
  };
  videos?: { results?: { key: string; site: string; type: string; official?: boolean }[] };
};

function authHeaders() {
  const key = process.env.TMDB_API_KEY;
  if (!key) throw new Error("TMDB_API_KEY manquant. Ajoute la clé dans les secrets.");
  // v4 read access tokens are JWTs (3 parts); v3 keys are plain 32-char strings
  return key.split(".").length === 3
    ? { headers: { Authorization: `Bearer ${key}` }, query: "" }
    : { headers: {} as Record<string, string>, query: `api_key=${encodeURIComponent(key)}` };
}

async function tmdb<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const { headers, query } = authHeaders();
  const search = new URLSearchParams({ language: "fr-FR", ...params });
  if (query) search.set("api_key", query.split("=")[1]!);
  const res = await fetch(`${TMDB_BASE}${path}?${search.toString()}`, { headers });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`TMDB ${res.status}: ${body.slice(0, 200)}`);
  }
  return (await res.json()) as T;
}

export async function assertAdmin(userId: string) {
  const { data } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!data) throw new Error("Admin requis");
}

export async function searchTmdbJob(query: string, page: number) {
  const data = await tmdb<{ results: TmdbSearchResult[]; total_pages: number }>("/search/movie", {
    query,
    page: String(page),
    include_adult: "false",
  });
  return {
    page,
    totalPages: data.total_pages,
    results: (data.results ?? []).map((r) => ({
      tmdbId: r.id,
      title: r.title,
      originalTitle: r.original_title ?? null,
      overview: r.overview ?? null,
      posterUrl: IMG(r.poster_path, "w342"),
      year: r.release_date ? Number(r.release_date.slice(0, 4)) : null,
      rating: r.vote_average ?? null,
    })),
  };
}

export async function discoverTmdbJob(kind: string, page: number) {
  const path =
    kind === "top_rated" ? "/movie/top_rated" : kind === "upcoming" ? "/movie/upcoming" : "/movie/popular";
  const data = await tmdb<{ results: TmdbSearchResult[]; total_pages: number }>(path, { page: String(page) });
  return {
    page,
    totalPages: data.total_pages,
    results: (data.results ?? []).map((r) => ({
      tmdbId: r.id,
      title: r.title,
      originalTitle: r.original_title ?? null,
      overview: r.overview ?? null,
      posterUrl: IMG(r.poster_path, "w342"),
      year: r.release_date ? Number(r.release_date.slice(0, 4)) : null,
      rating: r.vote_average ?? null,
    })),
  };
}

async function ensureCategory(name: string | null): Promise<string | null> {
  if (!name) return null;
  const slug = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const { data: existing } = await supabaseAdmin
    .from("categories")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (existing) return existing.id;
  const { data: created } = await supabaseAdmin
    .from("categories")
    .insert({ name, slug })
    .select("id")
    .maybeSingle();
  return created?.id ?? null;
}

export type TmdbImportItem = { tmdbId: number; videoUrl?: string | null };

export async function importTmdbMoviesJob(items: TmdbImportItem[], mode: "create" | "metadata_only") {
  const report = { imported: 0, updated: 0, skipped: 0, errors: [] as string[] };

  for (const item of items) {
    try {
      const details = await tmdb<TmdbDetails>(`/movie/${item.tmdbId}`, {
        append_to_response: "credits,videos",
      });

      const trailer = (details.videos?.results ?? []).find(
        (v) => v.site === "YouTube" && v.type === "Trailer",
      );
      const payload = {
        title: details.title,
        original_title: details.original_title ?? null,
        description: details.overview || null,
        poster_url: IMG(details.poster_path, "w500"),
        backdrop_url: IMG(details.backdrop_path, "w1280"),
        release_year: details.release_date ? Number(details.release_date.slice(0, 4)) : null,
        duration_minutes: details.runtime ?? null,
        original_language: details.original_language ?? null,
        category_id: await ensureCategory(details.genres?.[0]?.name ?? null),
        trailer_youtube_id: trailer?.key ?? null,
      };

      const { data: existing } = await supabaseAdmin
        .from("movies")
        .select("id")
        .eq("title", details.title)
        .maybeSingle();

      let movieId: string | null = existing?.id ?? null;

      if (existing) {
        await supabaseAdmin.from("movies").update(payload).eq("id", existing.id);
        report.updated += 1;
      } else if (mode === "metadata_only") {
        report.skipped += 1;
        continue;
      } else {
        const videoUrl = (item.videoUrl ?? "").trim();
        if (!videoUrl) {
          report.skipped += 1;
          report.errors.push(`${details.title}: aucune source vidéo fournie`);
          continue;
        }
        const { data: created, error } = await supabaseAdmin
          .from("movies")
          .insert({ ...payload, video_url: videoUrl })
          .select("id")
          .maybeSingle();
        if (error) throw error;
        movieId = created?.id ?? null;
        report.imported += 1;
      }

      if (movieId) {
        const cast = (details.credits?.cast ?? []).slice(0, 10);
        if (cast.length) {
          await supabaseAdmin.from("movie_cast").delete().eq("movie_id", movieId);
          await supabaseAdmin.from("movie_cast").insert(
            cast.map((c, i) => ({
              movie_id: movieId!,
              actor_name: c.name,
              role_name: c.character || null,
              photo_url: IMG(c.profile_path, "w185"),
              position: i,
            })),
          );
        }
      }
    } catch (err) {
      report.errors.push(`TMDB ${item.tmdbId}: ${(err as Error).message}`);
    }
  }

  return report;
}

export async function enrichExistingMoviesJob(limit: number) {
  const { data: movies } = await supabaseAdmin
    .from("movies")
    .select("id, title, release_year, poster_url, description")
    .or("poster_url.is.null,description.is.null")
    .limit(limit);

  const report = { updated: 0, notFound: 0, errors: [] as string[] };

  for (const movie of movies ?? []) {
    try {
      const search = await tmdb<{ results: TmdbSearchResult[] }>("/search/movie", {
        query: movie.title,
        include_adult: "false",
        ...(movie.release_year ? { year: String(movie.release_year) } : {}),
      });
      const best = search.results?.[0];
      if (!best) {
        report.notFound += 1;
        continue;
      }
      const details = await tmdb<TmdbDetails>(`/movie/${best.id}`, { append_to_response: "videos" });
      const trailer = (details.videos?.results ?? []).find(
        (v) => v.site === "YouTube" && v.type === "Trailer",
      );
      await supabaseAdmin
        .from("movies")
        .update({
          description: movie.description || details.overview || null,
          poster_url: movie.poster_url || IMG(details.poster_path, "w500"),
          backdrop_url: IMG(details.backdrop_path, "w1280"),
          release_year: movie.release_year ?? (details.release_date ? Number(details.release_date.slice(0, 4)) : null),
          duration_minutes: details.runtime ?? null,
          category_id: await ensureCategory(details.genres?.[0]?.name ?? null),
          trailer_youtube_id: trailer?.key ?? null,
        })
        .eq("id", movie.id);
      report.updated += 1;
    } catch (err) {
      report.errors.push(`${movie.title}: ${(err as Error).message}`);
    }
  }

  return report;
}
