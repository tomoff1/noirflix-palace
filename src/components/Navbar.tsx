import { Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { LogOut, Shield, Film, Heart } from "lucide-react";

export function Navbar() {
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-b from-background via-background/80 to-transparent">
      <div className="flex items-center justify-between px-4 md:px-12 h-16">
        <Link to="/" className="flex items-center gap-2">
          <Film className="h-7 w-7 text-primary" />
          <span className="text-display text-2xl md:text-3xl text-primary font-bold tracking-wider">REDFLIX</span>
        </Link>
        <nav className="flex items-center gap-2 md:gap-4">
          {user ? (
            <>
              <Link to="/browse" className="text-sm hover:text-primary transition-colors hidden sm:inline">Films</Link>
              <Link to="/favorites" className="flex items-center gap-1 text-sm hover:text-primary transition-colors">
                <Heart className="h-4 w-4" /> <span className="hidden sm:inline">Favoris</span>
              </Link>
              {isAdmin && (
                <Link to="/admin" className="flex items-center gap-1 text-sm hover:text-primary transition-colors">
                  <Shield className="h-4 w-4" /> Admin
                </Link>
              )}
              <Button variant="ghost" size="sm" onClick={async () => { await signOut(); navigate({ to: "/" }); }}>
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Button variant="default" size="sm" onClick={() => navigate({ to: "/auth" })}>Connexion</Button>
          )}
        </nav>
      </div>
    </header>
  );
}
