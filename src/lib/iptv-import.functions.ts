import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

type XtreamVod = {
  stream_id: number;
  name: string;
  stream_icon?: string;
  cover?: string;
  movie_image?: string;
  category_name?: string;
  category_id?: string | number;
  container_extension?: string;
  added?: string;
  rating?: string;
  plot?: string;
  info?: {
    plot?: string;
    movie_image?: string;
    cover_big?: string;
    backdrop_path?: string | string[];
    duration_secs?: string | number;
    duration?: string;
    releasedate?: string;
    releaseDate?: string;
  };
};

type XtreamSeries = {
  series_id: number;
  name: string;
  cover?: string;
  cover_big?: string;
  backdrop_path?: string | string[];
  plot?: string;
  genre?: string;
  releaseDate?: string;
  last_modified?: string;
  rating?: string;
  category_name?: string;
  category_id?: string | number;
};

type XtreamLive = {
  stream_id: number;
  name: string;
  stream_icon?: string;
  category_name?: string;
  category_id?: string | number;
  epg_channel_id?: string;
};

type XtreamCategory = {
  category_id: string | number;
  category_name: string;
};

function getCreds() {
  const url = process.env.IPTV_URL?.replace(/\/$/, "");
  const username = process.env.IPTV_USERNAME;
  const password = process.env.IPTV_PASSWORD;
  if (!url || !username || !password) {
    throw new Error("IPTV credentials missing");
  }
  return { url, username, password };
}

async function xtream<T>(action: string): Promise<T> {
  const { url, username, password } = getCreds();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  const endpoint = `${url}/player_api.php?username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}&action=${action}`;
  const r = await fetch(endpoint, {
    headers: { "User-Agent": "Mozilla/5.0" },
    signal: controller.signal,
  }).finally(() => clearTimeout(timeout));
  if (!r.ok) throw new Error(`Le serveur IPTV a refusé ${action} (${r.status})`);
  return r.json() as Promise<T>;
}

async function xtreamSafe<T>(action: string, fallback: T): Promise<T> {
  try {
    return await xtream<T>(action);
  } catch (error) {
    console.warn(`IPTV optional action failed: ${action}`, error);
    return fallback;
  }
}

function categoryMap(categories: XtreamCategory[]) {
  return new Map(categories.map((c) => [String(c.category_id), c.category_name]));
}

function categoryName(categoryId: unknown, fallback: string | undefined, categories: Map<string, string>) {
  return fallback || categories.get(String(categoryId ?? "")) || null;
}

function firstImage(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] || null : value || null;
}

function parseYear(value?: string) {
  const match = value?.match(/(19|20)\d{2}/);
  return match ? Number(match[0]) : null;
}

function parseDurationMinutes(item: XtreamVod) {
  const seconds = item.info?.duration_secs;
  if (seconds && Number(seconds) > 0) return Math.round(Number(seconds) / 60);
  const duration = item.info?.duration;
  const parts = duration?.split(":").map((part) => Number(part));
  if (parts?.length === 3 && parts.every(Number.isFinite)) return parts[0] * 60 + parts[1];
  if (parts?.length === 2 && parts.every(Number.isFinite)) return parts[0] * 60 + parts[1];
  return null;
}

function validRows<T extends { [key: string]: unknown }>(rows: T[], key: keyof T) {
  const seen = new Set<string>();
  return rows.filter((row) => {
    const value = row[key];
    if (value == null || value === "") return false;
    const marker = String(value);
    if (seen.has(marker)) return false;
    seen.add(marker);
    return true;
  });
}

async function insertInChunks(table: "movies" | "live_channels" | "series", rows: any[], size: number) {
  let added = 0;
  for (let i = 0; i < rows.length; i += size) {
    const chunk = rows.slice(i, i + size);
    const { error } = await supabaseAdmin.from(table).insert(chunk);
    if (error) throw new Error(`${table}: ${error.message}`);
    added += chunk.length;
  }
  return added;
}

async function assertAdmin(userId: string) {
  const { data } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!data) throw new Error("Admin requis");
}

/**
 * Lance un import complet : VOD + Séries + Live.
 * Limites configurables pour éviter les imports gigantesques.
 */
export const runIptvImport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      includeMovies?: boolean;
      includeSeries?: boolean;
      includeLive?: boolean;
      maxMovies?: number;
      maxSeries?: number;
      maxLive?: number;
    }) => ({
      includeMovies: input.includeMovies ?? true,
      includeSeries: input.includeSeries ?? true,
      includeLive: input.includeLive ?? true,
      maxMovies: Math.min(input.maxMovies ?? 2000, 5000),
      maxSeries: Math.min(input.maxSeries ?? 500, 2000),
      maxLive: Math.min(input.maxLive ?? 1000, 5000),
    })
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    await assertAdmin(userId);

    const { url, username, password } = getCreds();

    // log row
    const { data: logRow } = await supabaseAdmin
      .from("iptv_imports")
      .insert({ status: "running", triggered_by: userId })
      .select()
      .single();
    const logId = logRow?.id;

    let moviesAdded = 0;
    let seriesAdded = 0;
    let episodesAdded = 0;
    let liveAdded = 0;

    try {
      // ---------- VOD / Films ----------
      if (data.includeMovies) {
        const [vod, vodCategories] = await Promise.all([
          xtream<XtreamVod[]>("get_vod_streams"),
          xtreamSafe<XtreamCategory[]>("get_vod_categories", []),
        ]);
        const categories = categoryMap(vodCategories);
        const slice = vod.slice(0, data.maxMovies);

        // dedupe vs existing
        const { data: existing } = await supabaseAdmin
          .from("movies")
          .select("iptv_stream_id")
          .not("iptv_stream_id", "is", null);
        const existingSet = new Set(
          (existing ?? []).map((m) => Number(m.iptv_stream_id))
        );

        const rows = validRows(slice
          .filter((v) => !existingSet.has(Number(v.stream_id)))
          .map((v) => ({
            title: v.name || `Film ${v.stream_id}`,
            poster_url: v.stream_icon || v.cover || v.movie_image || v.info?.movie_image || v.info?.cover_big || null,
            backdrop_url: firstImage(v.info?.backdrop_path),
            video_url: `${url}/movie/${username}/${password}/${v.stream_id}.${v.container_extension || "mp4"}`,
            iptv_stream_id: v.stream_id,
            description: v.plot || v.info?.plot || null,
            release_year: parseYear(v.info?.releasedate || v.info?.releaseDate),
            duration_minutes: parseDurationMinutes(v),
            quality: "IPTV",
            original_language: "FR",
            file_size_gb: null,
            featured: false,
            category_id: null,
          })), "iptv_stream_id");

        moviesAdded = await insertInChunks("movies", rows, 200);
      }

      // ---------- Live channels ----------
      if (data.includeLive) {
        const [live, liveCategories] = await Promise.all([
          xtream<XtreamLive[]>("get_live_streams"),
          xtreamSafe<XtreamCategory[]>("get_live_categories", []),
        ]);
        const categories = categoryMap(liveCategories);
        const slice = live.slice(0, data.maxLive);

        const { data: existing } = await supabaseAdmin
          .from("live_channels")
          .select("iptv_stream_id");
        const existingSet = new Set(
          (existing ?? []).map((c) => Number(c.iptv_stream_id))
        );

        const rows = validRows(slice
          .filter((c) => !existingSet.has(Number(c.stream_id)))
          .map((c) => ({
            iptv_stream_id: c.stream_id,
            name: c.name || `Chaîne ${c.stream_id}`,
            logo_url: c.stream_icon || null,
            stream_url: `${url}/live/${username}/${password}/${c.stream_id}.m3u8`,
            category: categoryName(c.category_id, c.category_name, categories),
            epg_channel_id: c.epg_channel_id || null,
          })), "iptv_stream_id");

        liveAdded = await insertInChunks("live_channels", rows, 300);
      }

      // ---------- Series (sans épisodes pour rester rapide) ----------
      if (data.includeSeries) {
        const [series, seriesCategories] = await Promise.all([
          xtream<XtreamSeries[]>("get_series"),
          xtreamSafe<XtreamCategory[]>("get_series_categories", []),
        ]);
        const categories = categoryMap(seriesCategories);
        const slice = series.slice(0, data.maxSeries);

        const { data: existing } = await supabaseAdmin
          .from("series")
          .select("iptv_series_id");
        const existingSet = new Set(
          (existing ?? []).map((s) => Number(s.iptv_series_id))
        );

        const rows = validRows(slice
          .filter((s) => !existingSet.has(Number(s.series_id)))
          .map((s) => ({
            iptv_series_id: s.series_id,
            title: s.name || `Série ${s.series_id}`,
            cover_url: s.cover || s.cover_big || null,
            backdrop_url: firstImage(s.backdrop_path),
            plot: s.plot || null,
            genre: s.genre || null,
            category: categoryName(s.category_id, s.category_name, categories),
            release_year: s.releaseDate
              ? parseInt(s.releaseDate.slice(0, 4), 10) || null
              : null,
            rating: s.rating ? Number(s.rating) || null : null,
          })), "iptv_series_id");

        seriesAdded = await insertInChunks("series", rows, 200);
      }

      if (logId) {
        await supabaseAdmin
          .from("iptv_imports")
          .update({
            status: "success",
            finished_at: new Date().toISOString(),
            movies_added: moviesAdded,
            series_added: seriesAdded,
            episodes_added: episodesAdded,
            live_added: liveAdded,
          })
          .eq("id", logId);
      }

      return {
        ok: true,
        moviesAdded,
        seriesAdded,
        episodesAdded,
        liveAdded,
      };
    } catch (e: any) {
      if (logId) {
        await supabaseAdmin
          .from("iptv_imports")
          .update({
            status: "error",
            finished_at: new Date().toISOString(),
            error: String(e?.message || e),
          })
          .eq("id", logId);
      }
      throw e;
    }
  });

/**
 * Récupère tous les épisodes d'une série depuis l'IPTV et les insère.
 */
export const importSeriesEpisodes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { seriesId: string }) => input)
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    const { url, username, password } = getCreds();

    const { data: serie } = await supabaseAdmin
      .from("series")
      .select("id, iptv_series_id")
      .eq("id", data.seriesId)
      .single();
    if (!serie?.iptv_series_id) throw new Error("Série introuvable");

    const info = await xtream<{
      episodes?: Record<string, any[]>;
    }>(`get_series_info&series_id=${serie.iptv_series_id}`);

    const seasons = info?.episodes || {};
    const rows: any[] = [];
    for (const [seasonStr, eps] of Object.entries(seasons)) {
      const season = parseInt(seasonStr, 10) || 1;
      for (const ep of eps as any[]) {
        rows.push({
          series_id: serie.id,
          iptv_episode_id: Number(ep.id),
          season,
          episode: Number(ep.episode_num) || 0,
          title: ep.title || `S${season}E${ep.episode_num}`,
          plot: ep.info?.plot || null,
          duration_minutes: ep.info?.duration_secs
            ? Math.round(Number(ep.info.duration_secs) / 60)
            : null,
          video_url: `${url}/series/${username}/${password}/${ep.id}.${ep.container_extension || "mp4"}`,
          thumbnail_url: ep.info?.movie_image || null,
        });
      }
    }

    let added = 0;
    for (let i = 0; i < rows.length; i += 200) {
      const chunk = rows.slice(i, i + 200);
      const { error } = await supabaseAdmin
        .from("series_episodes")
        .upsert(chunk, { onConflict: "iptv_episode_id", ignoreDuplicates: true });
      if (!error) added += chunk.length;
    }
    return { ok: true, episodesAdded: added };
  });

/** Stats rapides pour l'UI admin */
export const iptvStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const [movies, series, episodes, live, lastImport] = await Promise.all([
      supabaseAdmin
        .from("movies")
        .select("id", { count: "exact", head: true })
        .not("iptv_stream_id", "is", null),
      supabaseAdmin.from("series").select("id", { count: "exact", head: true }),
      supabaseAdmin
        .from("series_episodes")
        .select("id", { count: "exact", head: true }),
      supabaseAdmin
        .from("live_channels")
        .select("id", { count: "exact", head: true }),
      supabaseAdmin
        .from("iptv_imports")
        .select("*")
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);
    return {
      movies: movies.count ?? 0,
      series: series.count ?? 0,
      episodes: episodes.count ?? 0,
      live: live.count ?? 0,
      lastImport: lastImport.data,
    };
  });
