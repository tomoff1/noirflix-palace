import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Cookie, X } from "lucide-react";
import { Link } from "@tanstack/react-router";

const KEY = "noirflix_cookie_consent_v1";

export function CookieBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!localStorage.getItem(KEY)) setShow(true);
  }, []);

  const decide = (value: "accepted" | "refused") => {
    localStorage.setItem(KEY, JSON.stringify({ value, at: new Date().toISOString() }));
    setShow(false);
  };

  if (!show) return null;
  return (
    <div className="fixed bottom-0 left-0 right-0 z-[100] p-3 sm:p-4 pointer-events-none">
      <div className="pointer-events-auto mx-auto max-w-3xl glass rounded-2xl border border-white/10 p-4 sm:p-5 shadow-2xl backdrop-blur-xl">
        <div className="flex items-start gap-3">
          <div className="hidden sm:flex h-10 w-10 rounded-full bg-pink-neon/20 items-center justify-center shrink-0">
            <Cookie className="h-5 w-5 text-pink-neon" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold text-white mb-1">🍪 Cookies</h3>
            <p className="text-xs text-white/70 leading-relaxed">
              On utilise des cookies essentiels (session, sécurité) et des mesures d'audience anonymisées pour améliorer NoirFlix.{" "}
              <Link to="/legal/cookies" className="underline text-pink-neon">En savoir plus</Link>.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => decide("accepted")} className="bg-pink-neon hover:bg-pink-neon/80 text-black font-semibold">
                Accepter
              </Button>
              <Button size="sm" variant="outline" onClick={() => decide("refused")}>
                Refuser
              </Button>
            </div>
          </div>
          <button
            onClick={() => decide("refused")}
            className="text-white/40 hover:text-white p-1"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
