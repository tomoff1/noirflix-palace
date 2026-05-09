import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const Route = createFileRoute("/legal/cookies")({
  component: CookiesPage,
  head: () => ({
    meta: [
      { title: "Politique cookies — REDFLIX" },
      { name: "description", content: "Utilisation des cookies sur REDFLIX." },
    ],
  }),
});

function CookiesPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 md:px-10 pt-32 pb-20">
        <h1 className="text-display text-4xl md:text-5xl tracking-wide mb-2">
          <span className="text-primary text-glow-red">COOKIES</span>
        </h1>
        <p className="text-sm text-muted-foreground mb-10">Dernière mise à jour : {new Date().toLocaleDateString("fr-FR")}</p>

        <div className="space-y-8 text-sm leading-relaxed text-muted-foreground">
          <section>
            <h2 className="text-foreground text-xl mb-2 font-semibold">1. Qu'est-ce qu'un cookie ?</h2>
            <p>Un cookie est un petit fichier déposé sur votre appareil lors de votre visite. Il permet de mémoriser des informations relatives à votre navigation.</p>
          </section>
          <section>
            <h2 className="text-foreground text-xl mb-2 font-semibold">2. Cookies essentiels</h2>
            <p>Indispensables au fonctionnement du site : session d'authentification, préférences d'affichage, sécurité. Ils ne peuvent pas être désactivés.</p>
          </section>
          <section>
            <h2 className="text-foreground text-xl mb-2 font-semibold">3. Cookies de mesure</h2>
            <p>Nous utilisons des outils anonymisés pour comprendre l'usage du service et améliorer l'expérience (pages vues, temps passé).</p>
          </section>
          <section>
            <h2 className="text-foreground text-xl mb-2 font-semibold">4. Gestion</h2>
            <p>Vous pouvez à tout moment configurer votre navigateur pour bloquer ou supprimer les cookies. Certaines fonctionnalités du site pourront alors être dégradées.</p>
          </section>
          <section>
            <h2 className="text-foreground text-xl mb-2 font-semibold">5. Durée</h2>
            <p>Les cookies sont conservés pour une durée maximale de 13 mois conformément aux recommandations de la CNIL.</p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
