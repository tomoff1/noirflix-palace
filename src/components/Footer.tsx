import { Link } from "@tanstack/react-router";
import { Clapperboard, Github, Twitter, Instagram } from "lucide-react";

export function Footer() {
  return (
    <footer className="relative mt-20 border-t border-border/60 bg-gradient-to-b from-transparent to-background">
      <div className="absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
      <div className="max-w-7xl mx-auto px-4 md:px-10 lg:px-14 py-14 grid grid-cols-2 md:grid-cols-4 gap-10">
        <div className="col-span-2">
          <Link to="/" className="flex items-center gap-2 group">
            <Clapperboard className="h-6 w-6 text-primary" />
            <span className="text-display text-2xl tracking-[0.18em]">
              <span className="text-primary text-glow-red">RED</span>FLIX
            </span>
          </Link>
          <p className="text-sm text-muted-foreground max-w-sm mt-4 leading-relaxed">
            Le cinéma à l'état pur. Films, séries et documentaires en streaming illimité, partout, tout le temps.
          </p>
          <div className="flex items-center gap-3 mt-5">
            {[Twitter, Instagram, Github].map((Icon, i) => (
              <a
                key={i}
                href="#"
                aria-label="social"
                className="h-9 w-9 inline-flex items-center justify-center rounded-full ring-1 ring-border hover:ring-primary hover:text-primary transition"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-xs uppercase tracking-widest text-muted-foreground mb-4 font-semibold">Découvrir</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/" className="hover:text-primary transition">Accueil</Link></li>
            <li><Link to="/browse" className="hover:text-primary transition">Catalogue</Link></li>
            <li><Link to="/favorites" className="hover:text-primary transition">Mes favoris</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs uppercase tracking-widest text-muted-foreground mb-4 font-semibold">Légal</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/legal/terms" className="hover:text-primary transition">Conditions</Link></li>
            <li><Link to="/legal/privacy" className="hover:text-primary transition">Confidentialité</Link></li>
            <li><Link to="/legal/cookies" className="hover:text-primary transition">Cookies</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border/60">
        <div className="max-w-7xl mx-auto px-4 md:px-10 lg:px-14 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} REDFLIX. Tous droits réservés.</p>
          <p className="tracking-widest uppercase">Le cinéma, en rouge sang.</p>
        </div>
      </div>
    </footer>
  );
}
