import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// XSS-safe: strip HTML tags and control chars
const clean = (s: string) =>
  s.replace(/<[^>]*>/g, "").replace(/[\x00-\x1F\x7F]/g, "").trim();

const Schema = z.object({
  title: z.string().min(1).max(200).transform(clean),
  year: z.union([z.number().int().min(1880).max(2100), z.null()]).optional(),
  note: z.union([z.string().max(500).transform(clean), z.null()]).optional(),
  // Honeypot: must be empty. Bots will fill it.
  website: z.string().max(0).optional().default(""),
});

export const submitFilmRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => Schema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    if (data.website && data.website.length > 0) {
      // Honeypot triggered — silently succeed
      return { ok: true };
    }
    if (!data.title) throw new Error("Titre requis");
    const { error } = await supabase.from("film_requests").insert({
      user_id: userId,
      title: data.title,
      year: data.year ?? null,
      note: data.note ?? null,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
