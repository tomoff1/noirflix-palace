import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const Route = createFileRoute("/legal/privacy")({
  component: PrivacyPage,
  head: () => ({
    meta: [
      { title: "Politique de confidentialité — REDFLIX" },
      { name: "description", content: "Comment REDFLIX collecte et protège vos données personnelles." },
    ],
  }),
});

function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 md:px-10 pt-32 pb-20">
        <h1 className="text-display text-4xl md:text-5xl tracking-wide mb-2">
          <span className="text-primary text-glow-red">CONFIDENTIALITÉ</span>
        </h1>
        <p className="text-sm text-muted-foreground mb-10">Dernière mise à jour : {new Date().toLocaleDateString("fr-FR")}</p>

        <div className="space-y-8 text-sm leading-relaxed text-muted-foreground">
          <section>
            <h2 className="text-foreground text-xl mb-2 font-semibold">1. Données collectées</h2>
            <p>Nous collectons les informations que vous fournissez (email, nom, avatar) ainsi que des données d'usage (films vus, favoris, commentaires) afin de personnaliser votre expérience.</p>
          </section>
          <section>
            <h2 className="text-foreground text-xl mb-2 font-semibold">2. Utilisation</h2>
            <p>Vos données servent uniquement à fournir le service : authentification, recommandations, historique de visionnage et fonctionnalités sociales (commentaires).</p>
          </section>
          <section>
            <h2 className="text-foreground text-xl mb-2 font-semibold">3. Partage</h2>
            <p>REDFLIX ne vend ni ne loue vos données à des tiers. Des sous-traitants techniques (hébergement, authentification) peuvent y accéder dans le strict cadre du service.</p>
          </section>
          <section>
            <h2 className="text-foreground text-xl mb-2 font-semibold">4. Conservation</h2>
            <p>Vos données sont conservées tant que votre compte est actif. Vous pouvez demander leur suppression à tout moment.</p>
          </section>
          <section>
            <h2 className="text-foreground text-xl mb-2 font-semibold">5. Vos droits</h2>
            <p>Conformément au RGPD, vous disposez d'un droit d'accès, de rectification, de suppression, d'opposition et de portabilité de vos données.</p>
          </section>
          <section>
            <h2 className="text-foreground text-xl mb-2 font-semibold">6. Sécurité</h2>
            <p>Nous mettons en œuvre des mesures techniques et organisationnelles appropriées pour protéger vos données contre tout accès non autorisé.</p>
          </section>
          <section>
            <h2 className="text-foreground text-xl mb-2 font-semibold">7. Contact</h2>
            <p>Pour exercer vos droits ou toute question, contactez-nous via le formulaire disponible dans votre espace personnel.</p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
