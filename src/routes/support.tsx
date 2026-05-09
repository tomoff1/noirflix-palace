import { createFileRoute } from "@tanstack/react-router";
import { LifeBuoy, Mail, MessageCircle } from "lucide-react";

export const Route = createFileRoute("/support")({
  head: () => ({ meta: [{ title: "Support — NoirFlix" }] }),
  component: Page,
});

const FAQ = [
  { q: "Comment télécharger une appli ?", a: "Va dans /telechargements, choisis ton appli puis clique sur Télécharger." },
  { q: "Je ne trouve pas un film", a: "Fais une demande dans /demande-film, on l'ajoute dès que possible." },
  { q: "Mon compte est bloqué", a: "Contacte-nous via le chat ou par email." },
  { q: "Le lecteur ne charge pas", a: "Vérifie ta connexion. Si le problème persiste, signale-le-nous." },
];

function Page() {
  return (
    <main className="pt-28 pb-20 px-4 md:px-6 max-w-3xl mx-auto">
      <header className="mb-6 animate-fade-up">
        <div className="inline-flex items-center gap-2 tag mb-3"><LifeBuoy className="h-3.5 w-3.5" /> Support</div>
        <h1 className="text-display text-3xl md:text-4xl font-extrabold">On est là pour <span className="text-gradient-neon">t'aider</span></h1>
      </header>
      <div className="grid sm:grid-cols-2 gap-3 mb-8">
        <a href="mailto:contact@noirflixhub.life" className="glass rounded-2xl p-5 hover:bg-white/10 transition-colors">
          <Mail className="h-5 w-5 mb-2 text-cyan-neon" />
          <div className="font-semibold">Email</div>
          <div className="text-xs text-white/60">contact@noirflixhub.life</div>
        </a>
        <a href="/discussion" className="glass rounded-2xl p-5 hover:bg-white/10 transition-colors">
          <MessageCircle className="h-5 w-5 mb-2 text-pink-neon" />
          <div className="font-semibold">Chat communautaire</div>
          <div className="text-xs text-white/60">Pose ta question en direct</div>
        </a>
      </div>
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
