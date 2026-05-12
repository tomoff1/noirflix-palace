import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { generateText, Output, tool, stepCountIs } from "ai";
import { createClient } from "@supabase/supabase-js";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Database } from "@/integrations/supabase/types";

const MODEL = "google/gemini-3-flash-preview";

function getModel() {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("LOVABLE_API_KEY manquant");
  return createLovableAiGatewayProvider(key)(MODEL);
}

async function requireAdmin(accessToken: string) {
  const url = process.env.SUPABASE_URL;
  const anon = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !anon) throw new Response("Supabase non configuré", { status: 500 });
  const sb = createClient<Database>(url, anon, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: u, error } = await sb.auth.getUser(accessToken);
  if (error || !u?.user) throw new Response("Unauthorized", { status: 401 });
  const { data: role } = await sb
    .from("user_roles")
    .select("role")
    .eq("user_id", u.user.id)
    .eq("role", "admin")
    .maybeSingle();
  if (!role) throw new Response("Forbidden", { status: 403 });
  return u.user;
}

// === 1. Admin AI chat ===
export const adminChat = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        accessToken: z.string(),
        messages: z.array(
          z.object({ role: z.enum(["user", "assistant"]), content: z.string() }),
        ),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin(data.accessToken);

    const [statsRes, usersCnt, commentsCnt] = await Promise.all([
      supabaseAdmin.rpc("admin_dashboard_stats" as any),
      supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("movie_comments").select("*", { count: "exact", head: true }),
    ]);

    const system = `Tu es l'assistant IA admin de NoirFlix Hub, plateforme de streaming.
Réponds en français, court et précis. Aide l'admin à gérer son site (films, users, modération, idées).

Stats actuelles (JSON):
${JSON.stringify(statsRes.data ?? {}, null, 2)}
Total utilisateurs: ${usersCnt.count ?? 0}
Total commentaires: ${commentsCnt.count ?? 0}`;

    const { text } = await generateText({
      model: getModel(),
      system,
      messages: data.messages,
    });
    return { text };
  });

// === 2. Génération métadonnées film ===
export const generateMovieMeta = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ accessToken: z.string(), title: z.string().min(1) }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin(data.accessToken);

    const { experimental_output: output } = await generateText({
      model: getModel(),
      experimental_output: Output.object({
        schema: z.object({
          description: z.string(),
          release_year: z.number().nullable(),
          category_suggestion: z.string().nullable(),
          duration_minutes: z.number().nullable(),
          original_language: z.string().nullable().optional().describe("Code ISO 2 lettres MAJUSCULES de la langue d'origine, ex: EN, FR, JP, KO, ES"),
          cast: z
            .array(
              z.object({
                actor_name: z.string(),
                role_name: z.string().nullable().optional(),
              }),
            )
            .optional()
            .describe("Distribution principale du film, jusqu'à 10 acteurs avec leur rôle"),
        }),
      }),
      prompt: `Génère les métadonnées du film "${data.title}".
- Synopsis en français (3-5 phrases captivantes).
- Langue d'origine (code ISO 2 lettres, ex EN/FR/JP/KO/ES).
- Distribution principale : 5 à 10 acteurs réels (ou plausibles si inconnu) avec le nom du rôle qu'ils interprètent.
- Genres possibles: Action, Horreur, Comédie, Drame, SF, Animation, Thriller, Aventure.
Si tu ne connais pas le film, invente du crédible.`,
    });
    return output;
  });

// === 3. Modération commentaire ===
export const moderateComment = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ accessToken: z.string(), content: z.string() }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin(data.accessToken);

    const { experimental_output: output } = await generateText({
      model: getModel(),
      experimental_output: Output.object({
        schema: z.object({
          severity: z.enum(["safe", "warn", "block"]),
          reason: z.string(),
        }),
      }),
      prompt: `Analyse ce commentaire pour insultes, spam, harcèlement, contenu illégal:
"""${data.content}"""
- safe = OK
- warn = limite (vulgaire mais pas insultant)
- block = à supprimer (insultes graves, spam, haine)
Réponds en français.`,
    });
    return output;
  });

// === 4. Notif Telegram ===
export const telegramNotify = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ accessToken: z.string(), text: z.string().min(1).max(4000) }).parse(d),
  )
  .handler(async ({ data }) => {
    await requireAdmin(data.accessToken);
    const apiKey = process.env.TELEGRAM_API_KEY;
    const lovableKey = process.env.LOVABLE_API_KEY;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (!apiKey || !lovableKey || !chatId) {
      return { ok: false, error: "Telegram non configuré (connecteur Telegram + secret TELEGRAM_CHAT_ID requis)" };
    }
    const res = await fetch("https://connector-gateway.lovable.dev/telegram/sendMessage", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        "X-Connection-Api-Key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ chat_id: chatId, text: data.text, parse_mode: "HTML" }),
    });
    const body = await res.json().catch(() => ({}));
    return { ok: res.ok, body };
  });
