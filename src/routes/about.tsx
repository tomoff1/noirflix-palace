import { createFileRoute, Link } from "@tanstack/react-router";
import { PillNavbar } from "@/components/PillNavbar";
import { Footer } from "@/components/Footer";
import { Film, Download, MessageSquare, Shield, Zap, Users, Heart, Play } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "À propos — Pourquoi NoirFlix" },
      { name: "description", content: "NoirFlix : films illimités, téléchargements rapides, communauté active. Tout ce qu'il faut pour vivre le cinéma autrement." },
      { property: "og:title", content: "À propos — Pourquoi NoirFlix" },
      { property: "og:description", content: "Films illimités, téléchargements rapides, communauté active." },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  const features = [
    { icon: Film, title: "Films illimités", desc: "Des centaines de films en HD/4K, mis à jour chaque semaine." },
    { icon: Download, title: "Téléchargements directs", desc: "Serveur rapide, sans pub, sans attente." },
    { icon: Users, title: "Communauté active", desc: "Discussions, salons privés, demandes de films." },
    { icon: Shield, title: "Sécurisé", desc: "Comptes protégés, chiffrement, modération active." },
    { icon: Zap, title: "Rapide partout", desc: "Optimisé mobile, tablette, ordinateur." },
    { icon: Heart, title: "100% gratuit", desc: "Pas d'abonnement, pas de carte bancaire, jamais." },
  ];

  return (
    <div className="min-h-screen pb-10">
      <PillNavbar />
      <main className="pt-24 pb-10 px-4 md:px-6 max-w-5xl mx-auto space-y-10">
        <section className="text-center space-y-4 animate-fade-up">
          <div className="inline-flex pill glass px-4 py-2 text-xs font-semibold tracking-wider text-white/80">À propos</div>
          <h1 className="text-display text-5xl md:text-7xl font-extrabold leading-[0.95]">
            Pourquoi <span className="text-gradient-neon">NoirFlix</span> ?
          </h1>
          <p className="text-lg md:text-xl text-white/70 max-w-2xl mx-auto">
            NoirFlix, c'est le tout-en-un cinéma : regarder, télécharger, échanger.
            Pensé pour ceux qui veulent voir des films sans galérer.
          </p>
        </section>

        <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((f) => {
            const I = f.icon;
            return (
              <div key={f.title} className="glass-strong rounded-2xl p-5 hover:-translate-y-0.5 transition-all">
                <I className="h-6 w-6 text-cyan-neon mb-3" />
                <h3 className="text-display font-bold text-lg">{f.title}</h3>
                <p className="text-sm text-white/60 mt-1">{f.desc}</p>
              </div>
            );
          })}
        </section>

        <section className="glass-strong rounded-3xl p-8 text-center relative overflow-hidden">
          <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full gradient-cyber opacity-20 blur-3xl" />
          <h2 className="text-display text-3xl md:text-4xl font-extrabold relative">Prêt à commencer ?</h2>
          <p className="text-white/70 mt-2 mb-6 relative">Inscription en 30 secondes. Aucune carte bancaire.</p>
          <Link to="/auth" className="relative pill gradient-cyber px-7 h-14 inline-flex items-center gap-2 font-semibold text-white shadow-pink-glow">
            <Play className="h-5 w-5 fill-current" /> Rejoindre NoirFlix
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
