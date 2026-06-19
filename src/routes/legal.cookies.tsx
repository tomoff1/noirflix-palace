import { createFileRoute, Link } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Cookie, Mail } from "lucide-react";

export const Route = createFileRoute("/legal/cookies")({
  component: CookiesPage,
  head: () => ({
    meta: [
      { title: "Politique cookies — NoirFlix" },
      { name: "description", content: "Quels cookies utilise NoirFlix, pourquoi et comment les gérer." },
    ],
  }),
});

function CookiesPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 md:px-10 pt-32 pb-20">
        <div className="inline-flex items-center gap-2 tag mb-3"><Cookie className="h-3.5 w-3.5" /> Cookies</div>
        <h1 className="text-display text-4xl md:text-5xl font-extrabold mb-2">
          Politique <span className="text-gradient-neon">cookies</span>
        </h1>
        <p className="text-sm text-white/50 mb-10">En vigueur au {new Date().toLocaleDateString("fr-FR")}</p>

        <div className="space-y-6 text-sm leading-relaxed text-white/70">
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">1. Qu'est-ce qu'un cookie ?</h2>
            <p>Un cookie est un petit fichier déposé sur ton appareil lors de ta visite. Il mémorise des informations relatives à ta navigation (session, préférences).</p>
          </section>
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">2. Cookies essentiels</h2>
            <p>Indispensables au fonctionnement : authentification, sécurité, préférences d'affichage. Ils ne peuvent pas être désactivés sans dégrader le service.</p>
          </section>
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">3. Cookies de mesure</h2>
            <p>Outils anonymisés pour comprendre l'usage (pages vues, temps passé) et améliorer l'expérience. Aucune donnée personnelle identifiable n'est partagée.</p>
          </section>
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">4. Gestion</h2>
            <p>Tu peux à tout moment configurer ton navigateur pour bloquer ou supprimer les cookies. Certaines fonctionnalités peuvent alors être dégradées.</p>
          </section>
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">5. Durée</h2>
            <p>Les cookies sont conservés pour une durée maximale de 13 mois, conformément aux recommandations de la CNIL.</p>
          </section>
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">6. Contact</h2>
            <p>Question sur les cookies ? Écris à <a href="mailto:contact@noirflixhub.life" className="text-cyan-neon hover:underline">contact@noirflixhub.life</a> ou via <Link to="/support" className="text-pink-neon hover:underline">/support</Link>.</p>
          </section>
        </div>

        <a href="mailto:contact@noirflixhub.life" className="mt-10 inline-flex items-center gap-2 pill gradient-cyber px-5 py-3 text-sm font-semibold text-white">
          <Mail className="h-4 w-4" /> contact@noirflixhub.life
        </a>
      </main>
      <Footer />
    </div>
  );
}
