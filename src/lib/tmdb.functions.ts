import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  assertAdmin,
  discoverTmdbJob,
  enrichExistingMoviesJob,
  importTmdbMoviesJob,
  searchTmdbJob,
  type TmdbImportItem,
} from "./tmdb.server";

export const searchTmdb = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { query: string; page?: number }) => ({
    query: String(input.query ?? "").slice(0, 120).trim(),
    page: Math.max(1, Math.min(input.page ?? 1, 100)),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    if (!data.query) return { page: 1, totalPages: 0, results: [] };
    return searchTmdbJob(data.query, data.page);
  });

export const discoverTmdb = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { kind?: string; page?: number }) => ({
    kind: ["popular", "top_rated", "upcoming"].includes(input.kind ?? "") ? input.kind! : "popular",
    page: Math.max(1, Math.min(input.page ?? 1, 100)),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    return discoverTmdbJob(data.kind, data.page);
  });

export const importTmdbMovies = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { items: TmdbImportItem[]; mode?: "create" | "metadata_only" }) => ({
    items: (input.items ?? []).slice(0, 50).map((i) => ({
      tmdbId: Number(i.tmdbId),
      videoUrl: typeof i.videoUrl === "string" ? i.videoUrl.slice(0, 2000) : null,
    })),
    mode: input.mode === "metadata_only" ? ("metadata_only" as const) : ("create" as const),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    return importTmdbMoviesJob(data.items, data.mode);
  });

export const enrichExistingMovies = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { limit?: number }) => ({
    limit: Math.max(1, Math.min(input.limit ?? 25, 100)),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.userId);
    return enrichExistingMoviesJob(data.limit);
  });
