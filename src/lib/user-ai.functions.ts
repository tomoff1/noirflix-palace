import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { generateText } from "ai";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const MODEL = "google/gemini-3-flash-preview";

function getModel() {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("LOVABLE_API_KEY manquant");
  return createLovableAiGatewayProvider(key)(MODEL);
}

// Vérifie qu'un appelant est bien un utilisateur authentifié.
async function requireUser(accessToken: string) {
  if (!accessToken) throw new Response("Unauthorized", { status: 401 });
  const { data, error } = await supabaseAdmin.auth.getUser(accessToken);
  if (error || !data?.user) throw new Response("Unauthorized", { status: 401 });
  return data.user;
}

// Rate-limiting très simple en mémoire (par utilisateur, par minute)
const rate = new Map<string, { n: number; ts: number }>();
function rateLimit(userId: string, max = 20) {
  const now = Date.now();
  const cur = rate.get(userId);
  if (!cur || now - cur.ts > 60_000) {
    rate.set(userId, { n: 1, ts: now });
    return;
  }
  cur.n++;
  if (cur.n > max) throw new Response("Too many requests", { status: 429 });
}

// Chat utilisateur — connaît le catalogue, recommande des films
export const userChat = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        accessToken: z.string().min(10),
        messages: z.array(
          z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(2000) }),
        ).max(30),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const user = await requireUser(data.accessToken);
    rateLimit(user.id);

    const { data: movies } = await supabaseAdmin
      .from("movies")
      .select("id, title, description, release_year, duration_minutes, categories(name)")
      .order("views_count", { ascending: false })
      .limit(80);

    const catalog = (movies ?? [])
      .map((m: any) => `- [${m.id}] "${m.title}" (${m.release_year ?? "?"}) — ${m.categories?.name ?? "N/A"} — ${(m.description ?? "").slice(0, 120)}`)
      .join("\n");

    const system = `Tu es Noiri, l'assistant cinéma de NoirFlix Hub. Tu parles français, ton chaleureux et passionné de films.
Aide l'utilisateur à choisir un film, donne des recommandations pertinentes et discute cinéma.
Quand tu recommandes un film du catalogue, cite-le entre guillemets exactement comme dans le catalogue.

Catalogue disponible (${movies?.length ?? 0} films):
${catalog}`;

    const { text } = await generateText({
      model: getModel(),
      system,
      messages: data.messages,
    });
    return { text };
  });

// Résumé IA des commentaires d'un film
export const summarizeComments = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ accessToken: z.string().min(10), movieId: z.string().uuid() }).parse(d),
  )
  .handler(async ({ data }) => {
    const user = await requireUser(data.accessToken);
    rateLimit(user.id, 10);

    const { data: movie } = await supabaseAdmin
      .from("movies")
      .select("title")
      .eq("id", data.movieId)
      .maybeSingle();

    const { data: comments } = await supabaseAdmin
      .from("movie_comments")
      .select("content")
      .eq("movie_id", data.movieId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (!comments || comments.length < 2) {
      return { text: "Pas assez d'avis pour générer un résumé.", count: comments?.length ?? 0 };
    }

    const joined = comments.map((c, i) => `${i + 1}. ${c.content}`).join("\n");

    const { text } = await generateText({
      model: getModel(),
      system: `Tu synthétises les avis des spectateurs en français. Sois concis (3-5 phrases). Indique le sentiment global (positif/mitigé/négatif), les points forts et faibles cités. Évite de citer les noms.`,
      prompt: `Film: "${movie?.title ?? "?"}"\n\nAvis des spectateurs:\n${joined}\n\nDonne une synthèse claire.`,
    });

    return { text, count: comments.length };
  });

// Recommandations IA personnalisées basées sur historique
export const recommendForUser = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ accessToken: z.string().min(10) }).parse(d))
  .handler(async ({ data }) => {
    const user = await requireUser(data.accessToken);
    rateLimit(user.id, 5);

    const [{ data: history }, { data: favs }, { data: ratings }, { data: movies }] = await Promise.all([
      supabaseAdmin.from("watch_history").select("movie_id, movies(title, categories(name))").eq("user_id", user.id).order("updated_at", { ascending: false }).limit(20),
      supabaseAdmin.from("favorites").select("movie_id, movies(title)").eq("user_id", user.id).limit(20),
      supabaseAdmin.from("movie_ratings").select("movie_id, rating, movies(title)").eq("user_id", user.id).gte("rating", 4).limit(20),
      supabaseAdmin.from("movies").select("id, title, description, release_year, poster_url, categories(name)").order("views_count", { ascending: false }).limit(120),
    ]);

    const seenIds = new Set<string>([...(history ?? []).map((h: any) => h.movie_id), ...(favs ?? []).map((f: any) => f.movie_id)]);
    const candidates = (movies ?? []).filter((m: any) => !seenIds.has(m.id));

    const profile = [
      `Films récemment vus: ${(history ?? []).map((h: any) => h.movies?.title).filter(Boolean).slice(0, 10).join(", ") || "aucun"}`,
      `Favoris: ${(favs ?? []).map((f: any) => f.movies?.title).filter(Boolean).join(", ") || "aucun"}`,
      `Bien notés (4-5★): ${(ratings ?? []).map((r: any) => r.movies?.title).filter(Boolean).join(", ") || "aucun"}`,
    ].join("\n");

    const catalog = candidates
      .slice(0, 80)
      .map((m: any) => `[${m.id}] "${m.title}" (${m.release_year ?? "?"}) — ${m.categories?.name ?? "N/A"} — ${(m.description ?? "").slice(0, 100)}`)
      .join("\n");

    if (!candidates.length) return { items: [], summary: "Tu as déjà tout vu ! 🎬" };

    const { text } = await generateText({
      model: getModel(),
      system: `Tu es Noiri, expert cinéma de NoirFlix. À partir du profil utilisateur, recommande 6 films du catalogue qui collent à ses goûts.
Réponds UNIQUEMENT en JSON valide, format strict:
{"summary":"phrase d'intro chaleureuse en français","items":[{"id":"uuid","reason":"pourquoi en 1 phrase fr"}]}`,
      prompt: `Profil utilisateur:\n${profile}\n\nCatalogue (non vu):\n${catalog}\n\nDonne 6 recommandations.`,
    });

    try {
      const cleaned = text.replace(/```json\s*|\s*```/g, "").trim();
      const parsed = JSON.parse(cleaned) as { summary: string; items: { id: string; reason: string }[] };
      const valid = parsed.items.filter((it) => candidates.some((m: any) => m.id === it.id));
      const enriched = valid.map((it) => {
        const movie = candidates.find((m: any) => m.id === it.id) as any;
        return { ...it, title: movie?.title, poster_url: movie?.poster_url, release_year: movie?.release_year };
      });
      return { items: enriched, summary: parsed.summary };
    } catch {
      return { items: [], summary: "Impossible de générer des recommandations pour le moment." };
    }
  });
