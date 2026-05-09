import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const Route = createFileRoute("/legal/terms")({
  component: TermsPage,
  head: () => ({
    meta: [
      { title: "Conditions d'utilisation — REDFLIX" },
      { name: "description", content: "Conditions générales d'utilisation de REDFLIX." },
    ],
  }),
});

function TermsPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 md:px-10 pt-32 pb-20 prose-invert">
        <h1 className="text-display text-4xl md:text-5xl tracking-wide mb-2">
          <span className="text-primary text-glow-red">CONDITIONS</span> D'UTILISATION
        </h1>
        <p className="text-sm text-muted-foreground mb-10">Dernière mise à jour : {new Date().toLocaleDateString("fr-FR")}</p>

        <div className="space-y-8 text-sm leading-relaxed text-muted-foreground">
          <section>
            <h2 className="text-foreground text-xl mb-2 font-semibold">1. Objet</h2>
            <p>Les présentes conditions régissent l'accès et l'utilisation de la plateforme REDFLIX, service de streaming de films, séries et documentaires.</p>
          </section>
          <section>
            <h2 className="text-foreground text-xl mb-2 font-semibold">2. Compte utilisateur</h2>
            <p>L'utilisateur s'engage à fournir des informations exactes lors de la création de son compte et à préserver la confidentialité de ses identifiants. Tout usage du compte est sous sa responsabilité.</p>
          </section>
          <section>
            <h2 className="text-foreground text-xl mb-2 font-semibold">3. Contenu</h2>
            <p>Les contenus mis à disposition sur REDFLIX sont protégés par le droit d'auteur. Toute reproduction, redistribution ou téléchargement non autorisé est strictement interdit.</p>
          </section>
          <section>
            <h2 className="text-foreground text-xl mb-2 font-semibold">4. Comportement</h2>
            <p>L'utilisateur s'engage à ne publier aucun contenu (commentaire, avis) illégal, haineux, diffamatoire ou contraire aux bonnes mœurs. REDFLIX se réserve le droit de modérer et supprimer tout contenu inapproprié.</p>
          </section>
          <section>
            <h2 className="text-foreground text-xl mb-2 font-semibold">5. Responsabilité</h2>
            <p>REDFLIX met tout en œuvre pour assurer la disponibilité du service mais ne garantit pas une absence totale d'interruption. Le service est fourni "en l'état".</p>
          </section>
          <section>
            <h2 className="text-foreground text-xl mb-2 font-semibold">6. Modification</h2>
            <p>REDFLIX se réserve le droit de modifier les présentes conditions à tout moment. Les utilisateurs seront informés des changements significatifs.</p>
          </section>
          <section>
            <h2 className="text-foreground text-xl mb-2 font-semibold">7. Contact</h2>
            <p>Pour toute question relative à ces conditions, contactez-nous via les canaux indiqués sur le site.</p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
