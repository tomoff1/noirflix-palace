import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useIdleLogout } from "@/hooks/useIdleLogout";
import { toast } from "sonner";

type AuthCtx = {
  session: Session | null;
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx>({
  session: null, user: null, isAdmin: false, loading: true,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Capture referral code from URL ?ref=<uuid>
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get("ref");
      if (ref && /^[0-9a-f-]{32,40}$/i.test(ref)) {
        localStorage.setItem("noirflix_ref", ref);
      }
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (s?.user) {
        setTimeout(async () => {
          // Check ban
          const { data: ban } = await supabase
            .from("banned_users")
            .select("user_id")
            .eq("user_id", s.user.id)
            .maybeSingle();
          if (ban) {
            await supabase.auth.signOut();
            setSession(null);
            setIsAdmin(false);
            if (typeof window !== "undefined") {
              alert("Ton compte a été banni. Contacte un admin.");
            }
            return;
          }
          const { data } = await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", s.user.id)
            .eq("role", "admin")
            .maybeSingle();
          setIsAdmin(!!data);

          // Referral capture: link this user to the referrer stored in localStorage
          try {
            const ref = typeof window !== "undefined" ? localStorage.getItem("noirflix_ref") : null;
            if (ref && ref !== s.user.id) {
              await supabase.from("referrals").insert({ referrer_id: ref, referred_id: s.user.id });
              localStorage.removeItem("noirflix_ref");
            }
          } catch {}
        }, 0);
      } else {
        setIsAdmin(false);
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Auto-logout after 30 min of inactivity (only when logged in)
  useIdleLogout(!!session);

  // Force-logout polling: admins can set profiles.force_logout_at to kick a user
  useEffect(() => {
    if (!session?.user) return;
    const userId = session.user.id;
    const loginTime = new Date(session.user.last_sign_in_at ?? Date.now()).getTime();
    let cancelled = false;
    const check = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("force_logout_at")
        .eq("id", userId)
        .maybeSingle();
      if (cancelled) return;
      const at = (data as any)?.force_logout_at ? new Date((data as any).force_logout_at).getTime() : 0;
      if (at && at > loginTime) {
        toast.error("Tu as été déconnecté par un administrateur.");
        await supabase.auth.signOut();
      }
    };
    check();
    const id = setInterval(check, 30000);
    return () => { cancelled = true; clearInterval(id); };
  }, [session]);

  return (
    <Ctx.Provider value={{
      session, user: session?.user ?? null, isAdmin, loading,
      signOut: async () => { await supabase.auth.signOut(); },
    }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
