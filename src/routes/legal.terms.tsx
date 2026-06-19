import { createFileRoute, Link } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Mail, Scale } from "lucide-react";

export const Route = createFileRoute("/legal/terms")({
  component: TermsPage,
  head: () => ({
    meta: [
      { title: "Conditions d'utilisation — NoirFlix" },
      { name: "description", content: "Conditions générales d'utilisation de NoirFlix : règles, droits et responsabilités." },
    ],
  }),
});

function TermsPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 md:px-10 pt-32 pb-20">
        <div className="inline-flex items-center gap-2 tag mb-3"><Scale className="h-3.5 w-3.5" /> Légal</div>
        <h1 className="text-display text-4xl md:text-5xl font-extrabold mb-2">
          Conditions <span className="text-gradient-neon">d'utilisation</span>
        </h1>
        <p className="text-sm text-white/50 mb-10">En vigueur au {new Date().toLocaleDateString("fr-FR")}</p>

        <div className="space-y-6 text-sm leading-relaxed text-white/70">
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">1. Objet</h2>
            <p>Les présentes conditions régissent l'accès et l'utilisation de la plateforme <strong>NoirFlix</strong> (noirflixhub.life), service en ligne de streaming, téléchargements, communauté et divertissement.</p>
          </section>
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">2. Compte utilisateur</h2>
            <p>Tu t'engages à fournir des informations exactes lors de la création de ton compte, à préserver la confidentialité de tes identifiants et à signaler toute utilisation non autorisée. Tout usage du compte reste sous ta responsabilité.</p>
          </section>
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">3. Contenu</h2>
            <p>Les contenus mis à disposition sur NoirFlix sont protégés par le droit d'auteur. Toute reproduction, redistribution ou téléchargement non autorisé en dehors des fonctions prévues est interdit.</p>
          </section>
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">4. Comportement</h2>
            <p>Aucun contenu illégal, haineux, diffamatoire, à caractère sexuel non consenti ou contraire aux bonnes mœurs n'est toléré. L'équipe NoirFlix modère et peut suspendre tout compte qui enfreint ces règles.</p>
          </section>
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">5. Disponibilité</h2>
            <p>NoirFlix met tout en œuvre pour assurer la disponibilité du service mais ne garantit pas une absence totale d'interruption (maintenance, incident, force majeure). Le service est fourni « en l'état ».</p>
          </section>
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">6. Codes & partages</h2>
            <p>Les codes et accès partagés via le support sont à usage strictement personnel. Toute revente ou diffusion massive entraîne la suspension immédiate du compte.</p>
          </section>
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">7. Évolution des conditions</h2>
            <p>NoirFlix peut modifier ces conditions à tout moment. Tu seras informé(e) par email ou via le site des changements significatifs.</p>
          </section>
          <section className="glass rounded-2xl p-5">
            <h2 className="text-white text-lg mb-2 font-semibold">8. Contact</h2>
            <p>Pour toute question juridique ou réclamation, écris-nous à <a href="mailto:contact@noirflixhub.life" className="text-cyan-neon hover:underline">contact@noirflixhub.life</a> ou via le <Link to="/support" className="text-pink-neon hover:underline">formulaire de support</Link>.</p>
          </section>
        </div>

        <a href="mailto:contact@noirflixhub.life" className="mt-10 inline-flex items-center gap-2 pill gradient-cyber px-5 py-3 text-sm font-semibold text-white">
          <Mail className="h-4 w-4" /> Une question ? contact@noirflixhub.life
        </a>
      </main>
      <Footer />
    </div>
  );
}
