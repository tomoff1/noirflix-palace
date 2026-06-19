import { createFileRoute } from "@tanstack/react-router";
import { LifeBuoy, Mail, MessageCircle, Send, CheckCircle2, AlertCircle, Loader2, Flag, Zap } from "lucide-react";
import { useState } from "react";
import { ReportDialog } from "@/components/ReportDialog";

export const Route = createFileRoute("/support")({
  head: () => ({ meta: [{ title: "Support — NoirFlix" }] }),
  component: Page,
});

const FAQ = [
  { q: "Comment télécharger une appli ?", a: "Va dans /telechargements, choisis ton appli puis clique sur Télécharger." },
  { q: "Je ne trouve pas un film", a: "Fais une demande dans /demande-film, on l'ajoute dès que possible." },
  { q: "Mon compte est bloqué", a: "Contacte-nous via le chat ou par email." },
  { q: "Le lecteur ne charge pas", a: "Vérifie ta connexion. Si le problème persiste, signale-le-nous." },
  { q: "Comment recevoir un code (Netflix, Disney+, etc.) ?", a: "Choisis la catégorie 'Demande de code' dans le formulaire ci-dessous, précise le service voulu — on t'envoie les infos par email." },
];

const CATEGORIES = [
  "Demande de code",
  "Problème technique",
  "Question sur un film/série",
  "Mon compte",
  "Autre",
];

function Page() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "", category: CATEGORIES[0], website: "" });
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [reportOpen, setReportOpen] = useState(false);

  const mailtoHref = () => {
    const subject = encodeURIComponent(form.subject || `[${form.category}] Demande NoirFlix`);
    const body = encodeURIComponent(
      `Bonjour,\n\n${form.message || "Décris ici ton message…"}\n\n— ${form.name || "Ton prénom"}`
    );
    return `mailto:contact@noirflixhub.life?subject=${subject}&body=${body}`;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    setErrorMsg("");
    try {
      const r = await fetch("/api/public/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || "Échec de l'envoi");
      }
      setStatus("sent");
      setForm({ name: "", email: "", subject: "", message: "", category: CATEGORIES[0], website: "" });
    } catch (err: any) {
      setStatus("error");
      setErrorMsg(err.message || "Une erreur est survenue");
    }
  };

  const update = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <main className="pt-28 pb-20 px-4 md:px-6 max-w-3xl mx-auto">
      <header className="mb-6 animate-fade-up">
        <div className="inline-flex items-center gap-2 tag mb-3"><LifeBuoy className="h-3.5 w-3.5" /> Support</div>
        <h1 className="text-display text-3xl md:text-4xl font-extrabold">On est là pour <span className="text-gradient-neon">t'aider</span></h1>
        <p className="text-white/60 mt-2 text-sm">Demande un code, signale un bug ou pose ta question — réponse sous 24-48h.</p>
      </header>

      <div className="grid sm:grid-cols-2 gap-3 mb-8">
        <a href="mailto:contact@noirflixhub.life" className="glass rounded-2xl p-5 hover:bg-white/10 transition-colors">
          <Mail className="h-5 w-5 mb-2 text-cyan-neon" />
          <div className="font-semibold">Email direct</div>
          <div className="text-xs text-white/60">contact@noirflixhub.life</div>
        </a>
        <a href="/discussion" className="glass rounded-2xl p-5 hover:bg-white/10 transition-colors">
          <MessageCircle className="h-5 w-5 mb-2 text-pink-neon" />
          <div className="font-semibold">Chat communautaire</div>
          <div className="text-xs text-white/60">Pose ta question en direct</div>
        </a>
      </div>

      <div className="grid sm:grid-cols-3 gap-3 mb-8">
        <a href="mailto:contact@noirflixhub.life?subject=Demande%20NoirFlix" className="glass rounded-2xl p-5 hover:bg-white/10 transition-colors">
          <Mail className="h-5 w-5 mb-2 text-cyan-neon" />
          <div className="font-semibold text-sm">Email direct</div>
          <div className="text-[11px] text-white/60 break-all">contact@noirflixhub.life</div>
        </a>
        <a href="/discussion" className="glass rounded-2xl p-5 hover:bg-white/10 transition-colors">
          <MessageCircle className="h-5 w-5 mb-2 text-pink-neon" />
          <div className="font-semibold text-sm">Chat / Messages</div>
          <div className="text-[11px] text-white/60">Pose ta question en direct</div>
        </a>
        <button onClick={() => setReportOpen(true)} className="glass rounded-2xl p-5 hover:bg-white/10 transition-colors text-left">
          <Flag className="h-5 w-5 mb-2 text-red-400" />
          <div className="font-semibold text-sm">Signaler</div>
          <div className="text-[11px] text-white/60">Bug, abus, membre…</div>
        </button>
      </div>

      <section className="glass rounded-3xl p-6 md:p-8 mb-10">
        <div className="flex items-start justify-between gap-3 mb-1">
          <h2 className="text-display text-xl font-bold">Nous contacter</h2>
          <a href={mailtoHref()} className="pill glass-strong px-3 h-9 inline-flex items-center gap-1.5 text-[11px] font-semibold hover:bg-white/10 shrink-0" title="Ouvrir dans ton appli mail">
            <Zap className="h-3.5 w-3.5 text-cyan-neon" /> Envoyer via mon mail
          </a>
        </div>
        <p className="text-xs text-white/60 mb-5">On te répond directement par email à l'adresse que tu indiques (réponse sous 24–48h).</p>

        {status === "sent" ? (
          <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-5 text-center">
            <CheckCircle2 className="h-8 w-8 mx-auto text-emerald-400 mb-2" />
            <div className="font-semibold">Message envoyé ✨</div>
            <p className="text-sm text-white/70 mt-1">Un email de confirmation vient de t'être envoyé. On te répond très vite.</p>
            <button onClick={() => setStatus("idle")} className="mt-4 text-xs text-cyan-neon hover:underline">Envoyer un autre message</button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <input type="text" name="website" value={form.website} onChange={update("website")} className="hidden" tabIndex={-1} autoComplete="off" aria-hidden />
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-white/60 mb-1 block">Ton nom</label>
                <input required maxLength={100} value={form.name} onChange={update("name")} className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-cyan-neon" placeholder="Alex" />
              </div>
              <div>
                <label className="text-xs text-white/60 mb-1 block">Ton email</label>
                <input required type="email" maxLength={255} value={form.email} onChange={update("email")} className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-cyan-neon" placeholder="alex@email.com" />
              </div>
            </div>
            <div>
              <label className="text-xs text-white/60 mb-1 block">Catégorie</label>
              <select value={form.category} onChange={update("category")} className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-cyan-neon">
                {CATEGORIES.map((c) => <option key={c} value={c} className="bg-black">{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-white/60 mb-1 block">Sujet</label>
              <input required maxLength={200} value={form.subject} onChange={update("subject")} className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-cyan-neon" placeholder="Ex : Code Netflix Premium" />
            </div>
            <div>
              <label className="text-xs text-white/60 mb-1 block">Message</label>
              <textarea required minLength={5} maxLength={4000} rows={6} value={form.message} onChange={update("message")} className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-cyan-neon resize-none" placeholder="Décris ta demande…" />
            </div>
            {status === "error" && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-sm flex gap-2 items-start">
                <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                <span className="text-red-200">{errorMsg}</span>
              </div>
            )}
            <button disabled={status === "sending"} className="w-full rounded-full bg-gradient-to-r from-pink-neon to-cyan-neon text-black font-semibold py-3 hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2">
              {status === "sending" ? <><Loader2 className="h-4 w-4 animate-spin" /> Envoi…</> : <><Send className="h-4 w-4" /> Envoyer</>}
            </button>
          </form>
        )}
      </section>

      <h2 className="text-display text-xl font-bold mb-3">FAQ</h2>
      <div className="space-y-2">
        {FAQ.map((f) => (
          <details key={f.q} className="glass rounded-2xl p-4 group">
            <summary className="cursor-pointer font-semibold list-none flex items-center justify-between">
              {f.q}
              <span className="text-white/40 group-open:rotate-180 transition-transform">▾</span>
            </summary>
            <p className="mt-2 text-sm text-white/70">{f.a}</p>
          </details>
        ))}
      </div>
    </main>
  );
}
