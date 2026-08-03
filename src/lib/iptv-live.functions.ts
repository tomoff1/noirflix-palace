import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { fetchLiveChannelsDirect } from "./iptv-live.server";

export const listLiveChannelsDirect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { limit?: number }) => ({
    limit: Math.max(1, Math.min(input?.limit ?? 1500, 3000)),
  }))
  .handler(async ({ data }) => {
    try {
      return { ok: true as const, channels: await fetchLiveChannelsDirect(data.limit) };
    } catch (error) {
      return { ok: false as const, channels: [], error: String((error as Error)?.message ?? error) };
    }
  });
