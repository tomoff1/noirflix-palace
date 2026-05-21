import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Fragment, useEffect, useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Logo } from "@/components/Logo";
import {
  Menu, X, Bell, Home, Film, Download, LifeBuoy, MessageSquare,
  Users, Gamepad2, MailPlus, Shield, LogOut, Search, ChevronRight, Gift, Info, UserCircle, ListPlus, Check, Sparkles, Tv, Clapperboard, ExternalLink,
} from "lucide-react";

const REPLIT_CATALOG_URL = "https://f519f01e-fd56-4d29-adaa-1223b9afd617-00-2laeqv72u5nky.janeway.replit.dev/catalog";
import { supabase } from "@/integrations/supabase/client";
import { LevelBadge } from "@/components/LevelBadge";

type NotifRow = { id: string; title: string; body: string | null; link: string | null; created_at: string; read: boolean };

export function PillNavbar() {
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState("");
  const [notifs, setNotifs] = useState<NotifRow[]>([]);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setMobileOpen(false); setNotifOpen(false); setSearchOpen(false); }, [pathname]);

  const loadNotifs = async () => {
    if (!user) return;
    const { data } = await supabase.from("user_notifications")
      .select("id,title,body,link,created_at,read")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }).limit(15);
    setNotifs((data as NotifRow[]) ?? []);
  };

  useEffect(() => {
    if (!user) return;
    loadNotifs();
    const ch = supabase.channel(`notifs-${user.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "user_notifications", filter: `user_id=eq.${user.id}` },
        (payload) => setNotifs((p) => [payload.new as NotifRow, ...p].slice(0, 15)))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user]);

  const unread = notifs.filter((n) => !n.read).length;

  const markAllRead = async () => {
    if (!user || unread === 0) return;
    await supabase.from("user_notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
    setNotifs((p) => p.map((n) => ({ ...n, read: true })));
  };

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 6) return "Bonne nuit";
    if (h < 12) return "Bonjour";
    if (h < 18) return "Bon après-midi";
    return "Bonsoir";
  })();

  const links = [
    { to: "/", label: "Accueil", icon: Home },
    { to: "/browse", label: "Films", icon: Film },
    { to: "/live", label: "IPTV Live", icon: Tv },
    { to: "/telechargements", label: "Téléchargements", icon: Download },
    { to: "/mes-listes", label: "Mes listes", icon: ListPlus },
    { to: "/recommandations", label: "Reco IA ✨", icon: Sparkles },
    { to: "/quiz", label: "Détente", icon: Gamepad2 },
    { to: "/communaute", label: "Communauté", icon: Users },
    { to: "/discussion", label: "Discussion", icon: MessageSquare },
    { to: "/demande-film", label: "Demande de film", icon: MailPlus },
    { to: "/inviter", label: "Inviter un ami", icon: Gift },
    { to: "/profil", label: "Mon profil", icon: UserCircle },
    { to: "/about", label: "À propos", icon: Info },
    { to: "/support", label: "Support", icon: LifeBuoy },
  ] as const;

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return;
    navigate({ to: "/browse", search: { q: q.trim() } as any });
    setSearchOpen(false);
  };

  const initial = (user?.email ?? "U")[0].toUpperCase();
  const displayName = (user?.user_metadata as any)?.display_name || user?.email?.split("@")[0] || "Invité";

  return (
    <header className="fixed top-0 inset-x-0 z-50 px-3 md:px-6 pt-3 md:pt-4">
      <div className="mx-auto max-w-6xl">
        <div className="glass-strong pill flex items-center gap-2 px-2 md:px-3 py-2 shadow-pop">
          <Link to="/" className="pl-1 pr-2 py-1 rounded-full hover:bg-white/5 transition-colors" aria-label="Accueil">
            <Logo size={32} />
          </Link>

          {user && (
            <button
              onClick={() => setMobileOpen((s) => !s)}
              className="ml-1 inline-flex items-center gap-2 px-3 md:px-4 h-10 pill bg-white/5 hover:bg-white/10 text-sm font-medium transition-colors"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              <span>{mobileOpen ? "Ferme" : "Menu"}</span>
            </button>
          )}

          <div className="ml-auto flex items-center gap-1.5 md:gap-2">
            {user && (
              <>
                <button
                  onClick={() => setSearchOpen((s) => !s)}
                  className="h-10 w-10 inline-flex items-center justify-center pill bg-white/5 hover:bg-white/10 transition-colors"
                  aria-label="Rechercher"
                >
                  <Search className="h-4 w-4" />
                </button>

                <div className="relative" ref={popRef}>
                  <button
                    onClick={() => { setNotifOpen((s) => !s); if (!notifOpen) setTimeout(markAllRead, 1500); }}
                    className="relative h-10 w-10 inline-flex items-center justify-center pill bg-white/5 hover:bg-white/10 transition-colors"
                    aria-label="Notifications"
                  >
                    <Bell className="h-4 w-4" />
                    {unread > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--neon-pink)] text-[10px] font-bold text-white flex items-center justify-center shadow-pink-glow">
                        {unread > 9 ? "9+" : unread}
                      </span>
                    )}
                  </button>
                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 glass-strong rounded-2xl p-2 shadow-pop animate-fade-in z-50">
                      <div className="flex items-center justify-between px-3 py-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-white/60">Notifications</span>
                        {unread > 0 && (
                          <button onClick={markAllRead} className="text-[10px] text-[var(--neon-cyan)] inline-flex items-center gap-1 hover:underline">
                            <Check className="h-3 w-3" /> Tout lu
                          </button>
                        )}
                      </div>
                      <div className="max-h-80 overflow-auto">
                        {notifs.length === 0 ? (
                          <div className="px-3 py-6 text-sm text-white/50 text-center">Aucune notification</div>
                        ) : notifs.map((n) => {
                          const Inner = (
                            <>
                              <div className="text-sm font-semibold flex items-center gap-2">
                                {!n.read && <span className="h-1.5 w-1.5 rounded-full bg-[var(--neon-pink)]" />}
                                {n.title}
                              </div>
                              {n.body && <div className="text-xs text-white/60 mt-0.5">{n.body}</div>}
                              <div className="text-[10px] text-white/40 mt-1">{new Date(n.created_at).toLocaleString("fr-FR")}</div>
                            </>
                          );
                          return n.link ? (
                            <Link key={n.id} to={n.link as any} onClick={() => setNotifOpen(false)} className="block px-3 py-2 rounded-xl hover:bg-white/5">{Inner}</Link>
                          ) : (
                            <div key={n.id} className="px-3 py-2 rounded-xl">{Inner}</div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <Link
                  to="/profil"
                  className="hidden md:inline-flex pill-border h-10 items-center gap-2 px-2 pr-3 hover:opacity-90 transition-opacity"
                >
                  <span className="h-7 w-7 rounded-full gradient-cyber flex items-center justify-center text-xs font-bold text-white">
                    {initial}
                  </span>
                  <span className="text-sm font-semibold">{displayName.slice(0, 12)}</span>
                  <LevelBadge compact />
                </Link>
                <Link
                  to="/profil"
                  className="md:hidden pill h-10 w-10 inline-flex items-center justify-center bg-white/5 hover:bg-white/10"
                  aria-label="Profil"
                >
                  <span className="h-7 w-7 rounded-full gradient-cyber flex items-center justify-center text-xs font-bold text-white">{initial}</span>
                </Link>
              </>
            )}
            {!user && (
              <button
                onClick={() => navigate({ to: "/auth" })}
                className="pill h-10 px-5 gradient-cyber text-white font-semibold text-sm shadow-pink-glow hover:scale-[1.02] transition-transform"
              >
                Se connecter
              </button>
            )}
          </div>
        </div>

        {searchOpen && user && (
          <form onSubmit={submitSearch} className="mt-2 mx-auto max-w-2xl animate-fade-in">
            <div className="glass-strong pill flex items-center gap-2 px-4 h-12 shadow-pop">
              <Search className="h-4 w-4 text-white/60" />
              <input
                autoFocus value={q} onChange={(e) => setQ(e.target.value)}
                placeholder="Rechercher un film, une appli…"
                className="bg-transparent outline-none text-sm flex-1"
              />
              <button type="submit" className="pill h-8 px-4 gradient-cyber text-xs font-bold text-white">OK</button>
            </div>
          </form>
        )}

        {mobileOpen && user && (
          <nav className="mt-2 glass-strong rounded-3xl p-3 shadow-pop animate-fade-in max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain pb-5">
            <div className="px-3 py-2 text-xs text-white/60">
              {greeting}, <span className="text-white font-semibold">{displayName}</span>
            </div>
            <ul className="space-y-1.5">
              {links.map((l) => {
                const Icon = l.icon;
                const active = l.to === "/" ? pathname === "/" : pathname.startsWith(l.to);
                return (
                  <Fragment key={l.to}>
                    <li>
                      <Link
                        to={l.to}
                        className={`flex items-center gap-3 pill px-4 py-3 text-sm font-medium transition-all ${
                          active ? "gradient-cyber text-white shadow-neon" : "bg-white/5 hover:bg-white/10"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span className="flex-1">{l.label}</span>
                        <ChevronRight className="h-4 w-4 opacity-60" />
                      </Link>
                    </li>
                    {l.to === "/browse" && (
                      <li>
                        <a
                          href={REPLIT_CATALOG_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 pill px-4 py-3 text-sm font-medium bg-white/5 hover:bg-white/10"
                        >
                          <Clapperboard className="h-4 w-4" />
                          <span className="flex-1">Catalogue Films</span>
                          <ExternalLink className="h-4 w-4 opacity-60" />
                        </a>
                      </li>
                    )}
                  </Fragment>
                );
              })}
              {isAdmin && (
                <li>
                  <Link to="/admin" className="flex items-center gap-3 pill px-4 py-3 text-sm font-semibold bg-white/5 hover:bg-white/10 text-pink-neon">
                    <Shield className="h-4 w-4" />
                    <span className="flex-1">Admin</span>
                    <ChevronRight className="h-4 w-4 opacity-60" />
                  </Link>
                </li>
              )}
              <li>
                <button
                  onClick={async () => { await signOut(); navigate({ to: "/" }); }}
                  className="w-full flex items-center gap-3 pill px-4 py-3 text-sm bg-white/5 hover:bg-white/10 text-white/70"
                >
                  <LogOut className="h-4 w-4" /> Déconnexion
                </button>
              </li>
            </ul>
          </nav>
        )}
      </div>
    </header>
  );
}
