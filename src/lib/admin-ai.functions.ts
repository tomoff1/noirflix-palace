import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { generateText, Output, tool, stepCountIs } from "ai";
import { createClient } from "@supabase/supabase-js";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Database } from "@/integrations/supabase/types";

const MODEL = "google/gemini-2.5-flash";

function getModel(modelId = MODEL) {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("LOVABLE_API_KEY manquant");
  return createLovableAiGatewayProvider(key)(modelId);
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
Réponds en français, court et précis. Aide l'admin à gérer son site.

Tu disposes d'OUTILS pour agir directement sur la base :
- searchMovies(query) : cherche des films par titre
- createMovie(title, category_slug?, release_year?, poster_url?, video_url?) : crée un film (synopsis + casting auto-générés)
- deleteMovie(id) : supprime un film
- updateMovie(id, field, value) : modifie un champ
- listCategories() : liste les catégories

Quand l'admin demande "ajoute Taxi 5", "supprime X", "passe Y en vedette" → utilise les outils.
Sinon, réponds normalement (stats, conseils).

Stats (JSON):
${JSON.stringify(statsRes.data ?? {}, null, 2)}
Utilisateurs: ${usersCnt.count ?? 0} | Commentaires: ${commentsCnt.count ?? 0}`;

    const tools = {
      searchMovies: tool({
        description: "Cherche des films par titre",
        inputSchema: z.object({ query: z.string() }),
        execute: async ({ query }) => {
          const { data: rows } = await supabaseAdmin
            .from("movies").select("id, title, release_year, featured, views_count")
            .ilike("title", `%${query}%`).limit(10);
          return rows ?? [];
        },
      }),
      listCategories: tool({
        description: "Liste les catégories",
        inputSchema: z.object({}),
        execute: async () => {
          const { data: rows } = await supabaseAdmin.from("categories").select("id, name, slug");
          return rows ?? [];
        },
      }),
      createMovie: tool({
        description: "Crée un film. Synopsis/casting/durée/année auto-générés.",
        inputSchema: z.object({
          title: z.string(),
          category_slug: z.string().nullable().optional(),
          release_year: z.number().nullable().optional(),
          poster_url: z.string().nullable().optional(),
          video_url: z.string().nullable().optional(),
        }),
        execute: async ({ title, category_slug, release_year, poster_url, video_url }) => {
          let meta: any = {};
          try {
            const { experimental_output } = await generateText({
              model: getModel(),
              experimental_output: Output.object({
                schema: z.object({
                  description: z.string(),
                  release_year: z.number().nullable().optional(),
                  duration_minutes: z.number().nullable().optional(),
                  original_language: z.string().nullable().optional(),
                  cast: z.array(z.object({ actor_name: z.string(), role_name: z.string().nullable().optional() })).optional(),
                }),
              }),
              prompt: `Métadonnées du film "${title}" en français. Synopsis 3-5 phrases + 5-8 acteurs avec rôle.`,
            });
            meta = experimental_output;
          } catch {}

          let category_id: string | null = null;
          if (category_slug) {
            const { data: c } = await supabaseAdmin.from("categories").select("id").eq("slug", category_slug).maybeSingle();
            category_id = c?.id ?? null;
          }
          const description = meta.description
            ? `${meta.description}\n\nLangue d'origine : ${meta.original_language ?? "EN"} 🇫🇷 VF / FR sur noirflixhub`
            : null;

          const { data: inserted, error } = await supabaseAdmin.from("movies").insert({
            title, description,
            release_year: release_year ?? meta.release_year ?? null,
            duration_minutes: meta.duration_minutes ?? null,
            original_language: meta.original_language ?? null,
            poster_url: poster_url ?? null,
            video_url: video_url ?? "",
            category_id,
          }).select("id").maybeSingle();
          if (error) return { success: false, error: error.message };

          if (inserted?.id && Array.isArray(meta.cast)) {
            await supabaseAdmin.from("movie_cast").insert(
              meta.cast.map((c: any, i: number) => ({
                movie_id: inserted.id, actor_name: c.actor_name,
                role_name: c.role_name ?? null, position: i,
              })),
            );
          }
          return { success: true, id: inserted?.id, title };
        },
      }),
      deleteMovie: tool({
        description: "Supprime un film par son id",
        inputSchema: z.object({ id: z.string() }),
        execute: async ({ id }) => {
          const { error } = await supabaseAdmin.from("movies").delete().eq("id", id);
          return error ? { success: false, error: error.message } : { success: true };
        },
      }),
      updateMovie: tool({
        description: "Modifie un champ d'un film",
        inputSchema: z.object({
          id: z.string(),
          field: z.enum(["title", "description", "release_year", "quality", "featured", "original_language", "duration_minutes"]),
          value: z.union([z.string(), z.number(), z.boolean(), z.null()]),
        }),
        execute: async ({ id, field, value }) => {
          const { error } = await supabaseAdmin.from("movies").update({ [field]: value } as any).eq("id", id);
          return error ? { success: false, error: error.message } : { success: true };
        },
      }),
    };

    try {
      const { text } = await generateText({
        model: getModel(),
        system,
        messages: data.messages,
        tools,
        stopWhen: stepCountIs(50),
      });
      return { text: text || "(réponse vide)" };
    } catch (e: any) {
      console.error("adminChat error:", e);
      return { text: `❌ Erreur IA: ${e?.message ?? String(e)}` };
    }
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
