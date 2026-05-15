import { createFileRoute } from "@tanstack/react-router";
import { createHash, timingSafeEqual } from "crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { generateText, Output } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway";

const GATEWAY = "https://connector-gateway.lovable.dev/telegram";

function deriveSecret(key: string) {
  return createHash("sha256").update(`telegram-webhook:${key}`).digest("base64url");
}
function safeEqual(a: string, b: string) {
  const A = Buffer.from(a), B = Buffer.from(b);
  return A.length === B.length && timingSafeEqual(A, B);
}

async function tg(method: string, body: any) {
  const lk = process.env.LOVABLE_API_KEY!;
  const tk = process.env.TELEGRAM_API_KEY!;
  return fetch(`${GATEWAY}/${method}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${lk}`,
      "X-Connection-Api-Key": tk,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

async function reply(chatId: number, text: string, replyTo?: number) {
  await tg("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    reply_to_message_id: replyTo,
    disable_web_page_preview: true,
  });
}

function getModel() {
  return createLovableAiGatewayProvider(process.env.LOVABLE_API_KEY!)("google/gemini-2.5-flash");
}

async function generateMovieMeta(title: string) {
  try {
    const { experimental_output } = await generateText({
      model: getModel(),
      experimental_output: Output.object({
        schema: z.object({
          description: z.string(),
          release_year: z.number().nullable().optional(),
          duration_minutes: z.number().nullable().optional(),
          original_language: z.string().nullable().optional(),
          poster_url: z.string().nullable().optional(),
          cast: z.array(z.object({
            actor_name: z.string(),
            role_name: z.string().nullable().optional(),
          })).optional(),
        }),
      }),
      prompt: `Métadonnées du film "${title}" en français. Synopsis 3-5 phrases captivantes. Casting principal 5-8 acteurs réels avec rôles. Année, durée, langue d'origine (code ISO 2 lettres).`,
    });
    return experimental_output as any;
  } catch {
    return {};
  }
}

const HELP = `🎬 <b>NoirFlix Bot</b>

<b>Commandes :</b>
/addfilm Titre — ajoute un film (IA auto)
/addfilm Titre | https://lien.mp4 — avec lien vidéo
/delfilm Titre ou ID — supprime
/notif Message — notif à tous les users
/stats — statistiques du site
/films — derniers films ajoutés
/help — cette aide`;

async function handleCommand(text: string, chatId: number, msgId: number) {
  const [cmdRaw, ...rest] = text.trim().split(/\s+/);
  const cmd = cmdRaw.split("@")[0].toLowerCase();
  const args = rest.join(" ").trim();

  if (cmd === "/start" || cmd === "/help") return reply(chatId, HELP, msgId);

  if (cmd === "/stats") {
    const { data } = await supabaseAdmin.rpc("admin_dashboard_stats" as any);
    const s: any = data ?? {};
    return reply(chatId, `📊 <b>Stats</b>\n🎬 Films : ${s.total_movies ?? 0}\n👥 Users : ${s.total_users ?? 0}\n👁 Vues : ${s.total_views ?? 0}\n💬 Comments : ${s.total_comments ?? 0}`, msgId);
  }

  if (cmd === "/films") {
    const { data } = await supabaseAdmin.from("movies").select("id,title,release_year").order("created_at", { ascending: false }).limit(15);
    const list = (data ?? []).map((m: any, i: number) => `${i + 1}. <b>${m.title}</b>${m.release_year ? ` (${m.release_year})` : ""}`).join("\n");
    return reply(chatId, list || "Aucun film", msgId);
  }

  if (cmd === "/notif") {
    if (!args) return reply(chatId, "Usage: /notif Ton message", msgId);
    const { data, error } = await supabaseAdmin.rpc("broadcast_notification" as any, {
      _title: "📢 Annonce", _body: args, _link: null, _kind: "info",
    });
    return reply(chatId, error ? `❌ ${error.message}` : `✅ Notif envoyée à ${data} users`, msgId);
  }

  if (cmd === "/addfilm") {
    if (!args) return reply(chatId, "Usage: /addfilm Titre [| https://lien.mp4]", msgId);
    const [titlePart, urlPart] = args.split("|").map((s) => s.trim());
    const title = titlePart;
    const videoUrl = urlPart || "";
    await reply(chatId, `🎬 Ajout de <b>${title}</b>... génération IA en cours`, msgId);

    const meta = await generateMovieMeta(title);
    const description = meta.description
      ? `${meta.description}\n\nLangue : ${meta.original_language ?? "EN"} 🇫🇷 VF`
      : null;

    const { data: inserted, error } = await supabaseAdmin.from("movies").insert({
      title,
      description,
      release_year: meta.release_year ?? null,
      duration_minutes: meta.duration_minutes ?? null,
      original_language: meta.original_language ?? null,
      poster_url: meta.poster_url ?? null,
      video_url: videoUrl,
    }).select("id").maybeSingle();

    if (error) return reply(chatId, `❌ Erreur : ${error.message}`, msgId);

    if (inserted?.id && Array.isArray(meta.cast)) {
      await supabaseAdmin.from("movie_cast").insert(
        meta.cast.map((c: any, i: number) => ({
          movie_id: inserted.id,
          actor_name: c.actor_name,
          role_name: c.role_name ?? null,
          position: i,
        })),
      );
    }
    return reply(chatId, `✅ <b>${title}</b> ajouté !\n🔗 https://noirflixhub.life/movie/${inserted?.id}`, msgId);
  }

  if (cmd === "/delfilm") {
    if (!args) return reply(chatId, "Usage: /delfilm Titre ou ID", msgId);
    const isUuid = /^[0-9a-f-]{36}$/i.test(args);
    let q = supabaseAdmin.from("movies").delete();
    q = isUuid ? q.eq("id", args) : q.ilike("title", `%${args}%`);
    const { error, count } = await (q as any).select("*", { count: "exact" });
    return reply(chatId, error ? `❌ ${error.message}` : `🗑 ${count ?? 0} film(s) supprimé(s)`, msgId);
  }

  return reply(chatId, "Commande inconnue. Tape /help", msgId);
}

export const Route = createFileRoute("/api/public/telegram/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const tk = process.env.TELEGRAM_API_KEY;
        if (!tk) return new Response("no key", { status: 500 });

        const expected = deriveSecret(tk);
        const got = request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "";
        if (!safeEqual(got, expected)) return new Response("Unauthorized", { status: 401 });

        const update = await request.json();
        const msg = update.message ?? update.edited_message;
        if (!msg?.chat?.id || !msg?.text) return Response.json({ ok: true });

        // Restrict to authorized chat ID
        const allowed = process.env.TELEGRAM_CHAT_ID;
        if (allowed && String(msg.chat.id) !== String(allowed) && String(msg.from?.id) !== String(allowed)) {
          await reply(msg.chat.id, "🚫 Bot privé. Tu n'es pas autorisé.", msg.message_id);
          return Response.json({ ok: true });
        }

        try {
          await handleCommand(msg.text, msg.chat.id, msg.message_id);
        } catch (e: any) {
          await reply(msg.chat.id, `❌ Erreur: ${e?.message ?? e}`, msg.message_id);
        }
        return Response.json({ ok: true });
      },
    },
  },
});
