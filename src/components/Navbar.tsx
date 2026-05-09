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
            ? "bg-background/85 backdrop-blur-xl border-b border-border/60 shadow-pop"
            : "bg-gradient-to-b from-background via-background/60 to-transparent"
        }`}
      >
        <div className="flex items-center justify-between gap-4 px-4 md:px-10 lg:px-14 h-16 md:h-[72px]">
          {/* Logo */}
          <Link
            to="/"
            aria-label="REDFLIX — accueil"
            className="group shrink-0 transition-transform duration-500 ease-cinema hover:scale-[1.04]"
          >
            <Logo size={36} />
          </Link>

          {/* Desktop nav */}
          {user && (
            <nav className="hidden md:flex items-center gap-7 ml-4">
              {navLinks.map((l) => {
                const active = isActive(l.to);
                return (
                  <Link
                    key={l.to}
                    to={l.to}
                    className={`text-sm tracking-wide uppercase font-medium link-cinema transition-colors ${
                      active ? "text-primary" : "text-foreground/80 hover:text-foreground"
                    }`}
                  >
                    {l.label}
                  </Link>
                );
              })}
              {isAdmin && (
                <Link
                  to="/admin"
                  className={`text-sm tracking-wide uppercase font-medium link-cinema flex items-center gap-1.5 ${
                    isActive("/admin") ? "text-primary" : "text-foreground/80 hover:text-foreground"
                  }`}
                >
                  <Shield className="h-3.5 w-3.5" /> Admin
                </Link>
              )}
            </nav>
          )}

          {/* Right actions */}
          <div className="flex items-center gap-1.5 md:gap-3 ml-auto">
            {user ? (
              <>
                <button
                  onClick={() => setSearchOpen((s) => !s)}
                  aria-label="Rechercher"
                  className="h-10 w-10 inline-flex items-center justify-center rounded-full hover:bg-secondary/60 text-foreground/80 hover:text-foreground transition"
                >
                  <Search className="h-4.5 w-4.5" />
                </button>
                <div className="hidden md:flex items-center gap-2 pl-2 border-l border-border/60">
                  <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary to-primary-deep flex items-center justify-center text-xs font-bold uppercase ring-2 ring-background">
                    {(user.email ?? "U")[0]}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={async () => { await signOut(); navigate({ to: "/" }); }}
                    aria-label="Déconnexion"
                  >
                    <LogOut className="h-4 w-4" />
                  </Button>
                </div>
                <button
                  className="md:hidden h-10 w-10 inline-flex items-center justify-center rounded-full hover:bg-secondary/60"
                  onClick={() => setMobileOpen((s) => !s)}
                  aria-label="Menu"
                >
                  {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
              </>
            ) : (
              <Button
                size="sm"
                className="shadow-red font-semibold tracking-wide uppercase text-xs"
                onClick={() => navigate({ to: "/auth" })}
              >
                Connexion
              </Button>
            )}
          </div>
        </div>

        {/* Search expand bar */}
        {searchOpen && user && (
          <form onSubmit={submitSearch} className="px-4 md:px-10 lg:px-14 pb-4 animate-fade-in">
            <div className="relative max-w-2xl mx-auto">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Rechercher un film, un genre, une année…"
                className="w-full h-12 pl-11 pr-4 rounded-full bg-card/80 backdrop-blur ring-1 ring-border focus:ring-primary outline-none text-sm transition"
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
