import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
const WARN_MS = 60 * 1000; // 1 minute warning

/**
 * Auto-logout after 30 min of inactivity.
 * Activates only when a session exists.
 */
export function useIdleLogout(enabled: boolean) {
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    let warnTimer: ReturnType<typeof setTimeout> | null = null;

    const reset = () => {
      if (timer) clearTimeout(timer);
      if (warnTimer) clearTimeout(warnTimer);
      warnTimer = setTimeout(() => {
        toast.warning("Tu seras déconnecté dans 1 minute pour inactivité.");
      }, TIMEOUT_MS - WARN_MS);
      timer = setTimeout(async () => {
        await supabase.auth.signOut();
        toast.info("Déconnecté pour inactivité (30 min).");
      }, TIMEOUT_MS);
    };

    const events = ["mousemove", "keydown", "click", "scroll", "touchstart", "visibilitychange"];
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();

    return () => {
      events.forEach((e) => window.removeEventListener(e, reset));
      if (timer) clearTimeout(timer);
      if (warnTimer) clearTimeout(warnTimer);
    };
  }, [enabled]);
}
