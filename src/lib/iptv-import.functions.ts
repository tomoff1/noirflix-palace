import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  assertIptvAdmin,
  getIptvStatsJob,
  importSeriesEpisodesJob,
  runIptvImportJob,
  type IptvImportOptions,
} from "./iptv-import.server";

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
    }): IptvImportOptions => ({
      includeMovies: input.includeMovies ?? true,
      includeSeries: input.includeSeries ?? true,
      includeLive: input.includeLive ?? true,
      maxMovies: Math.max(0, Math.min(input.maxMovies ?? 2000, 5000)),
      maxSeries: Math.max(0, Math.min(input.maxSeries ?? 500, 2000)),
      maxLive: Math.max(0, Math.min(input.maxLive ?? 1000, 5000)),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertIptvAdmin(context.userId);
    return runIptvImportJob(data, context.userId);
  });

export const importSeriesEpisodes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { seriesId: string }) => input)
  .handler(async ({ data, context }) => {
    await assertIptvAdmin(context.userId);
    return importSeriesEpisodesJob(data.seriesId);
  });

export const iptvStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertIptvAdmin(context.userId);
    return getIptvStatsJob();
  });
