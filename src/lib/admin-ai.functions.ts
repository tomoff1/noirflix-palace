import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { generateText, Output } from "ai";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const MODEL = "google/gemini-3-flash-preview";

function getModel() {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("LOVABLE_API_KEY manquant");
  return createLovableAiGatewayProvider(key)(MODEL);
}

async function ensureAdmin(supabase: any, userId: string) {
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!data) throw new Response("Forbidden: admin only", { status: 403 });
}

// === 1. Admin AI chat ===
export const adminChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        messages: z.array(
          z.object({ role: z.enum(["user", "assistant"]), content: z.string() }),
        ),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await ensureAdmin(context.supabase, context.userId);

    // Inject fresh site context
    const [{ data: stats }, { count: totalUsers }, { count: totalComments }] = await Promise.all([
      supabaseAdmin.rpc("admin_dashboard_stats" as any).then((r) => ({ data: r.data })),
      supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("movie_comments").select("*", { count: "exact", head: true }),
    ]);

    const system = `Tu es l'assistant IA admin de NoirFlix Hub, plateforme de streaming.
Tu réponds en français, court et précis. Tu aides l'admin à gérer son site (films, users, modération).

Stats actuelles (JSON):
${JSON.stringify(stats ?? {}, null, 2)}
Total utilisateurs: ${totalUsers ?? 0}
Total commentaires: ${totalComments ?? 0}

Conseille l'admin: idées de films à ajouter, problèmes de sécu, optimisations, modération...`;

    const { text } = await generateText({
      model: getModel(),
      system,
      messages: data.messages,
    });
    return { text };
  });

// === 2. Génération métadonnées film ===
export const generateMovieMeta = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ title: z.string().min(1) }).parse(d))
  .handler(async ({ data, context }) => {
    await ensureAdmin(context.supabase, context.userId);

    const { output } = await generateText({
      model: getModel(),
      output: Output.object({
        schema: z.object({
          description: z.string().describe("Synopsis en français, 3-5 phrases captivantes"),
          release_year: z.number().nullable().describe("Année de sortie si connue"),
          category_suggestion: z
            .string()
            .nullable()
            .describe("Genre suggéré (Action, Horreur, Comédie, Drame, SF, Animation, Thriller)"),
          duration_minutes: z.number().nullable(),
        }),
      }),
      prompt: `Génère les métadonnées du film: "${data.title}". Si tu ne connais pas le film, invente un synopsis crédible.`,
    });
    return output;
  });

// === 3. Modération commentaire ===
export const moderateComment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ content: z.string() }).parse(d))
  .handler(async ({ data, context }) => {
    await ensureAdmin(context.supabase, context.userId);

    const { output } = await generateText({
      model: getModel(),
      output: Output.object({
        schema: z.object({
          severity: z.enum(["safe", "warn", "block"]),
          reason: z.string(),
        }),
      }),
      prompt: `Analyse ce commentaire pour insultes, spam, harcèlement, contenu illégal:
"""${data.content}"""
- safe = OK
- warn = limite (vulgaire mais pas insultant)
- block = à supprimer (insultes, spam, haine)`,
    });
    return output;
  });

// === 4. Notif Telegram ===
async function sendTelegram(text: string) {
  const apiKey = process.env.TELEGRAM_API_KEY;
  const lovableKey = process.env.LOVABLE_API_KEY;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!apiKey || !lovableKey || !chatId) {
    return { ok: false, error: "Telegram non configuré (connecteur + TELEGRAM_CHAT_ID requis)" };
  }
  const res = await fetch("https://connector-gateway.lovable.dev/telegram/sendMessage", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
  });
  const body = await res.json();
  return { ok: res.ok, body };
}

export const telegramNotify = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ text: z.string().min(1).max(4000) }).parse(d))
  .handler(async ({ data, context }) => {
    await ensureAdmin(context.supabase, context.userId);
    return sendTelegram(data.text);
  });
