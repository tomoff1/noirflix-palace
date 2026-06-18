import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { MailPlus, Clock, CheckCircle2, XCircle } from "lucide-react";
import { z } from "zod";
import { submitFilmRequest } from "@/lib/film-request.functions";

export const Route = createFileRoute("/demande-film")({
  head: () => ({ meta: [{ title: "Demande de film — NoirFlix" }] }),
  component: Page,
});

type Req = { id: string; title: string; year: number | null; note: string | null; status: string; created_at: string };

const ClientSchema = z.object({
  title: z.string().trim().min(1, "Titre requis").max(200, "Max 200 caractères"),
  year: z.string().regex(/^\d{0,4}$/, "Année invalide").optional(),
  note: z.string().max(500, "Max 500 caractères").optional(),
});

function Page() {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [year, setYear] = useState("");
  const [note, setNote] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [formLoadedAt] = useState(() => Date.now());
  const [list, setList] = useState<Req[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = () => {
    if (!user) return;
    supabase.from("film_requests").select("*").eq("user_id", user.id).order("created_at", { ascending: false })
      .then(({ data }) => setList((data as Req[]) ?? []));
  };
  useEffect(refresh, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return toast.error("Connecte-toi");
    if (website) return; // honeypot
    if (Date.now() - formLoadedAt < 1500) return toast.error("Trop rapide, réessaie.");
    const parsed = ClientSchema.safeParse({ title, year, note });
    if (!parsed.success) return toast.error(parsed.error.issues[0]?.message ?? "Données invalides");
    setLoading(true);
    try {
      await submitFilmRequest({
        data: {
          title: parsed.data.title,
          year: parsed.data.year ? Number(parsed.data.year) : null,
          note: parsed.data.note?.trim() || null,
          website: "",
        },
      });
      toast.success("Demande envoyée !");
      setTitle(""); setYear(""); setNote(""); refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <main className="pt-28 px-4 max-w-md mx-auto text-center">
        <div className="glass rounded-3xl p-8">
          <h1 className="text-display text-2xl font-bold mb-2">Connecte-toi</h1>
          <p className="text-white/60 mb-4">Pour demander un film, il faut un compte.</p>
          <Link to="/auth" className="pill gradient-cyber px-6 py-2.5 inline-block font-semibold text-white">Se connecter</Link>
        </div>
      </main>
    );
  }

  const StatusIcon = ({ s }: { s: string }) =>
    s === "approved" ? <CheckCircle2 className="h-4 w-4 text-green-neon" />
    : s === "rejected" ? <XCircle className="h-4 w-4 text-pink-neon" />
    : <Clock className="h-4 w-4 text-white/60" />;

  return (
    <main className="pt-28 pb-20 px-4 md:px-6 max-w-3xl mx-auto">
      <header className="mb-6 animate-fade-up">
        <div className="inline-flex items-center gap-2 tag mb-3"><MailPlus className="h-3.5 w-3.5" /> Demande de film</div>
        <h1 className="text-display text-3xl md:text-4xl font-extrabold">
          Tu veux un film qui n'est pas là ? <span className="text-gradient-neon">Dis-le-nous.</span>
        </h1>
      </header>

      <form onSubmit={submit} className="glass rounded-3xl p-5 md:p-6 space-y-4" autoComplete="off">
        {/* Honeypot anti-spam — invisible to humans, filled by bots */}
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }}
          aria-hidden="true"
        />

        <div>
          <label className="text-xs text-white/60 font-semibold uppercase tracking-wider">Titre du film *</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200}
            className="mt-1 w-full glass-strong rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-[var(--ring)]" placeholder="Ex. Inception" />
        </div>
        <div>
          <label className="text-xs text-white/60 font-semibold uppercase tracking-wider">Année (optionnel)</label>
          <input value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric"
            className="mt-1 w-full glass-strong rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-[var(--ring)]" placeholder="2010" />
        </div>
        <div>
          <label className="text-xs text-white/60 font-semibold uppercase tracking-wider">Précisions (optionnel)</label>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3}
            className="mt-1 w-full glass-strong rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-[var(--ring)] resize-none" placeholder="VOSTFR, 4K, saga complète…" />
        </div>
        <button disabled={loading} className="pill gradient-cyber px-6 py-3 font-semibold text-white shadow-neon disabled:opacity-60">
          {loading ? "Envoi…" : "Envoyer la demande"}
        </button>
      </form>

      <h2 className="mt-10 mb-3 text-display text-xl font-bold">Mes demandes</h2>
      {list.length === 0 ? (
        <div className="glass rounded-3xl p-6 text-white/50 text-sm">Aucune demande pour le moment.</div>
      ) : (
        <ul className="space-y-2">
          {list.map((r) => (
            <li key={r.id} className="glass rounded-2xl p-4 flex items-center gap-3">
              <StatusIcon s={r.status} />
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{r.title}{r.year ? ` (${r.year})` : ""}</div>
                {r.note && <div className="text-xs text-white/50 truncate">{r.note}</div>}
              </div>
              <span className="tag text-xs uppercase">{r.status}</span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
