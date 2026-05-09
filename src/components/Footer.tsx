import { Link } from "@tanstack/react-router";
import { Github, Twitter, Instagram } from "lucide-react";
import { Logo } from "@/components/Logo";

export function Footer() {
  return (
    <footer className="relative mt-24 border-t border-border bg-background">
      {/* Top neon ticker */}
      <div className="overflow-hidden border-b border-border bg-card/40">
        <div className="flex whitespace-nowrap text-mono text-[10px] tracking-[0.4em] py-2.5 text-foreground/40 animate-marquee">
          {Array.from({ length: 2 }).map((_, k) => (
            <div key={k} className="flex shrink-0">
              {[
                "// REDFLIX",
                "STREAMING //",
                "● SIGNAL · LIVE",
                "EST. 2025",
                "BUILT FOR CINEPHILES",
                "4K HDR · DOLBY ATMOS",
                "// REDFLIX",
                "ALWAYS ONLINE",
              ].map((t, i) => (
                <span key={i} className="px-6 inline-flex items-center gap-3">
                  <span className={i === 2 ? "text-cyan-neon" : ""}>{t}</span>
                  <span className="text-primary">×</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-10 lg:px-14 py-16 grid grid-cols-2 md:grid-cols-4 gap-10">
        <div className="col-span-2">
          <Link to="/" aria-label="REDFLIX — accueil" className="inline-flex">
            <Logo size={36} />
          </Link>
          <p className="text-sm text-muted-foreground max-w-md mt-5 leading-relaxed">
            Le cinéma à l'état pur. Films, séries et documentaires en streaming illimité — sans compromis.
          </p>
          <div className="flex items-center gap-2 mt-6">
            {[Twitter, Instagram, Github].map((Icon, i) => (
              <a
                key={i}
                href="#"
                aria-label="social"
                className="h-10 w-10 inline-flex items-center justify-center border border-border hover:border-cyan-neon hover:text-cyan-neon transition-colors"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
          <div className="mt-6 text-mono text-[10px] tracking-[0.3em] text-foreground/40 uppercase">
            ► sys.status: <span className="text-cyan-neon">online</span>
          </div>
        </div>

        <div>
          <h4 className="text-mono text-[10px] uppercase tracking-[0.3em] text-cyan-neon mb-5 flex items-center gap-2">
            <span className="h-px w-4 bg-cyan-neon" /> Découvrir
          </h4>
          <ul className="space-y-3 text-sm text-mono tracking-wide">
            <li><Link to="/" className="hover:text-primary transition">→ Accueil</Link></li>
            <li><Link to="/browse" className="hover:text-primary transition">→ Catalogue</Link></li>
            <li><Link to="/favorites" className="hover:text-primary transition">→ Mes favoris</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-mono text-[10px] uppercase tracking-[0.3em] text-primary mb-5 flex items-center gap-2">
            <span className="h-px w-4 bg-primary" /> Légal
          </h4>
          <ul className="space-y-3 text-sm text-mono tracking-wide">
            <li><Link to="/legal/terms" className="hover:text-cyan-neon transition">→ Conditions</Link></li>
            <li><Link to="/legal/privacy" className="hover:text-cyan-neon transition">→ Confidentialité</Link></li>
            <li><Link to="/legal/cookies" className="hover:text-cyan-neon transition">→ Cookies</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="max-w-7xl mx-auto px-4 md:px-10 lg:px-14 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-mono uppercase tracking-[0.3em] text-foreground/50">
          <p>© {new Date().getFullYear()} REDFLIX // ALL RIGHTS RESERVED</p>
          <p className="text-cyan-neon">// CINEMA · DECODED</p>
        </div>
      </div>
    </footer>
  );
}
