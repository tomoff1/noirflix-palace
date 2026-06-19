import { Link } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";
import { Github, Twitter, Instagram, Heart, Mail, MessageCircle } from "lucide-react";

export function Footer() {
  return (
    <footer className="relative mt-20 pt-10">
      <div className="max-w-6xl mx-auto px-4 md:px-6">
        <div className="glass rounded-3xl p-8 md:p-10 grid md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <Logo size={36} />
            <p className="text-sm text-white/60 mt-4 max-w-md leading-relaxed">
              NoirFlix — films, téléchargements, communauté et détente. Une plateforme tout-en-un, rapide et sécurisée.
            </p>
            <a href="mailto:contact@noirflixhub.life" className="mt-4 inline-flex items-center gap-2 text-sm text-white/80 hover:text-cyan-neon transition-colors">
              <Mail className="h-4 w-4" /> contact@noirflixhub.life
            </a>
            <div className="flex items-center gap-2 mt-5">
              {[Twitter, Instagram, Github].map((Icon, i) => (
                <a key={i} href="#" aria-label="social" className="h-10 w-10 pill glass-strong inline-flex items-center justify-center hover:bg-white/10 transition-colors">
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
            <div className="mt-5 inline-flex items-center gap-2 text-xs text-white/50">
              <span className="live-dot" /> Tous les services sont opérationnels
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3 text-cyan-neon">Naviguer</h4>
            <ul className="space-y-2 text-sm text-white/70">
              <li><Link to="/" className="hover:text-white">Accueil</Link></li>
              <li><Link to="/browse" className="hover:text-white">Films</Link></li>
              <li><Link to="/telechargements" className="hover:text-white">Téléchargements</Link></li>
              <li><Link to="/discussion" className="hover:text-white">Discussion</Link></li>
              <li><Link to="/messages" className="hover:text-white">Messages privés</Link></li>
              <li><Link to="/quiz" className="hover:text-white">Détente</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3 text-pink-neon">Légal</h4>
            <ul className="space-y-2 text-sm text-white/70">
              <li><Link to="/legal/terms" className="hover:text-white">Conditions</Link></li>
              <li><Link to="/legal/privacy" className="hover:text-white">Confidentialité</Link></li>
              <li><Link to="/legal/cookies" className="hover:text-white">Cookies</Link></li>
              <li><Link to="/support" className="hover:text-white">Support</Link></li>
            </ul>
          </div>
        </div>

        <div className="py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/50">
          <p>© {new Date().getFullYear()} NoirFlix · Tous droits réservés</p>
          <p className="inline-flex items-center gap-1.5">Fait avec <Heart className="h-3 w-3 text-pink-neon fill-pink-neon" /> par la team</p>
        </div>
      </div>
    </footer>
  );
}
