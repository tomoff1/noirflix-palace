// Mapping de la table `movies` existante vers les champs du catalogue public.

export const FILMS_PAGE_SIZE = 40;

export type Film = {
  id: string;
  title: string;
  poster: string | null;
  year: number | null;
  /** Genres séparés par des virgules (nom de la catégorie du film). */
  genres: string | null;
  synopsis: string | null;
  /** Durée en minutes. */
  duration: number | null;
  categoryId: string | null;
};

export type MovieRow = {
  id: string;
  title: string;
  poster_url: string | null;
  release_year: number | null;
  category_id: string | null;
  description: string | null;
  duration_minutes: number | null;
  categories: { name: string } | null;
};

export function toFilm(row: MovieRow): Film {
  return {
    id: row.id,
    title: row.title.trim(),
    poster: row.poster_url,
    year: row.release_year,
    genres: row.categories?.name ?? null,
    synopsis: row.description,
    duration: row.duration_minutes,
    categoryId: row.category_id,
  };
}

/** 109 -> "1 h 49", 45 -> "45 min". */
export function formatDuration(minutes: number | null | undefined): string | null {
  if (minutes == null || !Number.isFinite(minutes) || minutes <= 0) return null;
  const total = Math.round(minutes);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} min`;
  return `${h} h ${String(m).padStart(2, "0")}`;
}

export function splitGenres(genres: string | null | undefined): string[] {
  if (!genres) return [];
  const seen = new Set<string>();
  for (const part of genres.split(",")) {
    const g = part.trim();
    if (g) seen.add(g);
  }
  return [...seen];
}

export function isHlsUrl(url: string): boolean {
  try {
    return new URL(url, "http://localhost").pathname.toLowerCase().endsWith(".m3u8");
  } catch {
    return false;
  }
}

export type StreamSource = { src: string; isHls: boolean; downloadUrl: string | null };

/**
 * Transforme `video_url` en source lisible par le lecteur.
 * Les vidéos envoyées sur le site (chunked://) passent par le lecteur protégé
 * existant, qui exige la session du membre.
 */
export function resolveStream(filmId: string, videoUrl: string | null | undefined, accessToken: string | null | undefined): StreamSource | null {
  if (!videoUrl) return null;
  if (videoUrl.startsWith("chunked://")) {
    if (!accessToken) return null;
    return { src: `/api/public/video/${filmId}?t=${encodeURIComponent(accessToken)}`, isHls: false, downloadUrl: null };
  }
  if (/^https?:\/\//i.test(videoUrl)) {
    return { src: videoUrl, isHls: isHlsUrl(videoUrl), downloadUrl: videoUrl };
  }
  return null;
}
