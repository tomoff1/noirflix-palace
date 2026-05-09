import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { LogOut, Shield, Heart, Search, Menu, X, Home, Compass } from "lucide-react";
import { Logo } from "@/components/Logo";

export function Navbar() {
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { setMobileOpen(false); setSearchOpen(false); }, [pathname]);

  const navLinks = [
    { to: "/", label: "Accueil", icon: Home },
    { to: "/browse", label: "Films", icon: Compass },
    { to: "/favorites", label: "Favoris", icon: Heart },
  ] as const;

  const isActive = (p: string) => p === "/" ? pathname === "/" : pathname.startsWith(p);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return;
    navigate({ to: "/browse", search: { q: q.trim() } as any });
    setSearchOpen(false);
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-cinema ${
          scrolled
            ? "bg-background/90 backdrop-blur-xl border-b border-border"
            : "bg-gradient-to-b from-background via-background/70 to-transparent"
        }`}
      >
        <div className="flex items-center justify-between gap-4 px-4 md:px-10 lg:px-14 h-16 md:h-[70px]">
          {/* Logo */}
          <Link
            to="/"
            aria-label="REDFLIX — accueil"
            className="group shrink-0 transition-transform duration-300 ease-cinema hover:translate-x-[-1px] hover:translate-y-[-1px]"
          >
            <Logo size={36} />
          </Link>

          {/* Desktop nav */}
          {user && (
            <nav className="hidden md:flex items-center gap-1 ml-6">
              {navLinks.map((l, i) => {
                const active = isActive(l.to);
                return (
                  <Link
                    key={l.to}
                    to={l.to}
                    className={`text-mono text-[11px] tracking-[0.25em] uppercase font-medium px-3 py-2 transition-colors ${
                      active
                        ? "text-cyan-neon"
                        : "text-foreground/60 hover:text-foreground"
                    }`}
                  >
                    <span className="text-foreground/30 mr-2">0{i + 1}</span>{l.label}
                  </Link>
                );
              })}
              {isAdmin && (
                <Link
                  to="/admin"
                  className={`text-mono text-[11px] tracking-[0.25em] uppercase font-medium px-3 py-2 flex items-center gap-1.5 ${
                    isActive("/admin") ? "text-primary" : "text-foreground/60 hover:text-primary"
                  }`}
                >
                  <Shield className="h-3 w-3" /> Admin
                </Link>
              )}
            </nav>
          )}

          {/* Right actions */}
          <div className="flex items-center gap-2 md:gap-3 ml-auto">
            {user ? (
              <>
                <button
                  onClick={() => setSearchOpen((s) => !s)}
                  aria-label="Rechercher"
                  className="h-10 w-10 inline-flex items-center justify-center border border-border hover:border-cyan-neon hover:text-cyan-neon text-foreground/70 transition-colors"
                >
                  <Search className="h-4 w-4" />
                </button>
                <div className="hidden md:flex items-center gap-2 pl-3 ml-1 border-l border-border">
                  <div className="h-9 w-9 bg-primary text-primary-foreground flex items-center justify-center text-sm font-display font-bold uppercase border border-primary">
                    {(user.email ?? "U")[0]}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={async () => { await signOut(); navigate({ to: "/" }); }}
                    aria-label="Déconnexion"
                    className="rounded-none hover:bg-secondary"
                  >
                    <LogOut className="h-4 w-4" />
                  </Button>
                </div>
                <button
                  className="md:hidden h-10 w-10 inline-flex items-center justify-center border border-border hover:border-cyan-neon"
                  onClick={() => setMobileOpen((s) => !s)}
                  aria-label="Menu"
                >
                  {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
              </>
            ) : (
              <Button
                size="sm"
                className="font-display font-bold uppercase text-xs tracking-[0.2em] rounded-none border border-primary hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[4px_4px_0_0_var(--neon-cyan)] transition-all duration-200"
                onClick={() => navigate({ to: "/auth" })}
              >
                ► Connexion
              </Button>
            )}
          </div>
        </div>

        {/* Search expand bar */}
        {searchOpen && user && (
          <form onSubmit={submitSearch} className="px-4 md:px-10 lg:px-14 pb-4 animate-fade-in">
            <div className="relative max-w-2xl mx-auto">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-cyan-neon" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="// rechercher · titre · genre · année"
                className="w-full h-12 pl-11 pr-4 bg-card border border-border focus:border-cyan-neon outline-none text-sm text-mono tracking-wide transition-colors"
              />
            </div>
          </form>
        )}

        {/* Mobile menu */}
        {mobileOpen && user && (
          <nav className="md:hidden px-4 pb-4 animate-fade-in border-t border-border/40 bg-background/95 backdrop-blur-xl">
            <div className="flex flex-col gap-1 pt-3">
              {navLinks.map((l) => {
                const active = isActive(l.to);
                const Icon = l.icon;
                return (
                  <Link
                    key={l.to}
                    to={l.to}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium ${
                      active ? "bg-primary/15 text-primary" : "hover:bg-secondary/60"
                    }`}
                  >
                    <Icon className="h-4 w-4" /> {l.label}
                  </Link>
                );
              })}
              {isAdmin && (
                <Link
                  to="/admin"
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium ${
                    isActive("/admin") ? "bg-primary/15 text-primary" : "hover:bg-secondary/60"
                  }`}
                >
                  <Shield className="h-4 w-4" /> Admin
                </Link>
              )}

              <div className="mt-3 pt-3 border-t border-border/40 flex items-center gap-3 px-2">
                <div className="h-9 w-9 rounded-full bg-gradient-to-br from-primary to-primary-deep flex items-center justify-center text-xs font-bold uppercase ring-2 ring-background">
                  {(user.email ?? "U")[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-muted-foreground">Connecté</p>
                  <p className="text-sm font-medium truncate">{user.email}</p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  className="gap-2"
                  onClick={async () => { await signOut(); setMobileOpen(false); navigate({ to: "/" }); }}
                >
                  <LogOut className="h-4 w-4" /> Quitter
                </Button>
              </div>
            </div>
          </nav>
        )}
      </header>
    </>
  );
}
