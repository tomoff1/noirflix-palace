import { createFileRoute, Link } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Mail, Shield } from "lucide-react";

export const Route = createFileRoute("/legal/privacy")({
  component: PrivacyPage,
  head: () => ({
    meta: [
      { title: "Confidentialité — NoirFlix" },
      { name: "description", content: "Comment NoirFlix collecte, utilise et protège tes données personnelles. RGPD compliant." },
    ],
  }),
});

function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 md:px-10 pt-32 pb-20">
        <div className="inline-flex items-center gap-2 tag mb-3"><Shield className="h-3.5 w-3.5" /> Vie privée</div>
        <h1 className="text-display text-4xl md:text-5xl font-extrabold mb-2">
          Politique de <span className="text-gradient-neon">confidentialité</span>
        </h1>
        <p className="text-sm text-white/50 mb-10">En vigueur au {new Date().toLocaleDateString("fr-FR")}</p>

        <div className="space-y-6 text-sm leading-relaxed text-white/70">
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">1. Responsable du traitement</h2>
            <p>NoirFlix — site noirflixhub.life. Contact : <a href="mailto:contact@noirflixhub.life" className="text-cyan-neon hover:underline">contact@noirflixhub.life</a>.</p>
          </section>
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">2. Données collectées</h2>
            <p>Email, nom d'affichage, avatar, ainsi que des données d'usage (films vus, favoris, commentaires, messages chat) afin de personnaliser ton expérience.</p>
          </section>
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">3. Utilisation</h2>
            <p>Tes données servent uniquement à fournir le service : authentification, recommandations, historique, fonctionnalités sociales et envoi d'emails transactionnels (confirmation, support, sécurité).</p>
          </section>
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">4. Partage</h2>
            <p>NoirFlix ne vend ni ne loue tes données. Des sous-traitants techniques (hébergement, base de données, email) y accèdent uniquement dans le cadre du service.</p>
          </section>
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">5. Conservation</h2>
            <p>Tes données sont conservées tant que ton compte est actif. Tu peux demander leur suppression à tout moment à <a href="mailto:contact@noirflixhub.life" className="text-cyan-neon hover:underline">contact@noirflixhub.life</a>.</p>
          </section>
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">6. Tes droits (RGPD)</h2>
            <p>Tu disposes des droits d'accès, de rectification, de suppression, d'opposition, de limitation et de portabilité. Exerce-les via le formulaire <Link to="/support" className="text-pink-neon hover:underline">/support</Link> ou par email.</p>
          </section>
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">7. Sécurité</h2>
            <p>Mots de passe hashés, connexions chiffrées (HTTPS), accès base limité, sauvegardes régulières. En cas d'incident de sécurité, tu seras informé(e) sous 72h.</p>
          </section>
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">8. Désinscription</h2>
            <p>Chaque email inclut un lien de désinscription. Tu peux aussi gérer tes préférences via <Link to="/unsubscribe" className="text-pink-neon hover:underline">/unsubscribe</Link>.</p>
          </section>
        </div>

        <a href="mailto:contact@noirflixhub.life" className="mt-10 inline-flex items-center gap-2 pill gradient-cyber px-5 py-3 text-sm font-semibold text-white">
          <Mail className="h-4 w-4" /> Exercer mes droits
        </a>
      </main>
      <Footer />
    </div>
  );
}
