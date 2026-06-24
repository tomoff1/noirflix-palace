import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { PillNavbar } from "@/components/PillNavbar";
import { Footer } from "@/components/Footer";
import { User, Image as ImageIcon, Globe, Lock, Save, Calendar, BadgeCheck, Upload, Trophy, Sparkles, Bell } from "lucide-react";
import { PushNotificationToggle } from "@/components/PushNotificationToggle";
import { toast } from "sonner";

const BADGE_INFO: Record<string, { icon: string; label: string; desc: string }> = {
  cinephile: { icon: "🎬", label: "Cinéphile", desc: "10 films regardés" },
  marathon: { icon: "🏃", label: "Marathon", desc: "50 films regardés" },
  critique: { icon: "✍️", label: "Critique", desc: "20 commentaires" },
  pionnier: { icon: "🚀", label: "Pionnier", desc: "Top 10 inscrits" },
  level_5: { icon: "⭐", label: "Niveau 5", desc: "Atteins le niveau 5" },
  level_10: { icon: "💎", label: "Niveau 10", desc: "Atteins le niveau 10" },
};

export const Route = createFileRoute("/profil")({
  head: () => ({ meta: [{ title: "Mon profil — NoirFlix" }] }),
  component: ProfilePage,
});

type Tab = "infos" | "avatar" | "socials" | "notifications" | "security";

type ProfileRow = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  socials: Record<string, string> | null;
  pseudo_changed_at: string | null;
  created_at: string;
};

function ProfilePage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("infos");
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [busy, setBusy] = useState(false);

  // form state
  const [pseudo, setPseudo] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [socials, setSocials] = useState<Record<string, string>>({});
  const [pwd, setPwd] = useState("");
  const [pwd2, setPwd2] = useState("");
  const [xpRow, setXpRow] = useState<{ xp: number; level: number } | null>(null);
  const [badges, setBadges] = useState<{ badge_code: string; unlocked_at: string }[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle().then(({ data }) => {
      const p = data as any as ProfileRow | null;
      if (!p) return;
      setProfile(p);
      setPseudo(p.display_name ?? "");
      setBio(p.bio ?? "");
      setAvatarUrl(p.avatar_url ?? "");
      setSocials(p.socials ?? {});
    });
    supabase.from("user_xp").select("xp,level").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      if (data) setXpRow(data as any);
    });
    supabase.from("user_badges").select("badge_code,unlocked_at").eq("user_id", user.id).order("unlocked_at", { ascending: false }).then(({ data }) => {
      setBadges((data as any) ?? []);
    });
  }, [user]);

  if (loading) return <div className="min-h-screen" />;
  if (!user) {
    navigate({ to: "/auth" });
    return null;
  }

  const daysSincePseudoChange = profile?.pseudo_changed_at
    ? Math.floor((Date.now() - new Date(profile.pseudo_changed_at).getTime()) / 86400_000)
    : 31;
  const canChangePseudo = daysSincePseudoChange >= 30;

  const saveInfos = async () => {
    if (!pseudo.trim() || pseudo.trim().length < 3 || pseudo.trim().length > 30) {
      toast.error("Pseudo entre 3 et 30 caractères");
      return;
    }
    const update: any = { bio };
    if (pseudo !== (profile?.display_name ?? "")) {
      if (!canChangePseudo) {
        toast.error(`Tu pourras changer ton pseudo dans ${30 - daysSincePseudoChange} jour(s)`);
        return;
      }
      update.display_name = pseudo.trim();
      update.pseudo_changed_at = new Date().toISOString();
    }
    setBusy(true);
    const { error } = await supabase.from("profiles").update(update).eq("id", user.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Profil enregistré ✨");
    setProfile((p) => (p ? { ...p, ...update } : p));
  };

  const saveAvatar = async (url: string) => {
    setAvatarUrl(url);
    const { error } = await supabase.from("profiles").update({ avatar_url: url }).eq("id", user.id);
    if (error) return toast.error(error.message);
    toast.success("Avatar mis à jour");
  };

  const onAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return toast.error("Max 3 Mo");
    setBusy(true);
    const path = `${user.id}/avatar-${Date.now()}.${file.name.split(".").pop()}`;
    const { error } = await supabase.storage.from("posters").upload(path, file, { upsert: true });
    if (error) { setBusy(false); return toast.error(error.message); }
    const { data } = supabase.storage.from("posters").getPublicUrl(path);
    await saveAvatar(data.publicUrl);
    setBusy(false);
  };

  const saveSocials = async () => {
    setBusy(true);
    const cleaned = Object.fromEntries(Object.entries(socials).filter(([, v]) => (v ?? "").trim()));
    const { error } = await supabase.from("profiles").update({ socials: cleaned }).eq("id", user.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Réseaux enregistrés");
  };

  const changePassword = async () => {
    if (pwd.length < 8) return toast.error("Min. 8 caractères");
    if (pwd !== pwd2) return toast.error("Les mots de passe ne correspondent pas");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pwd });
    setBusy(false);
    if (error) return toast.error(error.message);
    setPwd(""); setPwd2("");
    toast.success("Mot de passe changé ✓");
  };

  const initial = (pseudo || user.email || "U")[0].toUpperCase();
  const joinedAt = profile?.created_at ? new Date(profile.created_at).toLocaleDateString("fr-FR") : "—";

  return (
    <div className="min-h-screen pb-10">
      <PillNavbar />
      <main className="pt-24 pb-10 px-4 md:px-6 max-w-3xl mx-auto space-y-5">
        {/* Header */}
        <section className="glass-strong rounded-3xl p-6 shadow-pop animate-fade-up text-center relative overflow-hidden">
          <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full gradient-cyber opacity-20 blur-3xl" />
          <div className="relative inline-block">
            {avatarUrl ? (
              <img src={avatarUrl} alt={pseudo} className="h-28 w-28 rounded-3xl object-cover mx-auto shadow-pink-glow" />
            ) : (
              <div className="h-28 w-28 rounded-3xl gradient-cyber flex items-center justify-center text-5xl font-extrabold text-white mx-auto shadow-pink-glow">
                {initial}
              </div>
            )}
          </div>
          <h1 className="text-display text-3xl md:text-4xl font-extrabold mt-4 text-gradient-neon">{pseudo || "Sans pseudo"}</h1>
          <div className="text-xs text-white/60 mt-1">{user.email}</div>
          <div className="flex items-center justify-center gap-2 mt-3 flex-wrap">
            <span className="pill bg-white/5 px-3 py-1 inline-flex items-center gap-1.5 text-xs"><BadgeCheck className="h-3.5 w-3.5 text-cyan-neon" /> Utilisateur</span>
            <span className="pill bg-white/5 px-3 py-1 inline-flex items-center gap-1.5 text-xs"><Calendar className="h-3.5 w-3.5 text-pink-neon" /> Inscrit le {joinedAt}</span>
          </div>
        </section>

        {/* XP & Badges */}
        <section className="glass-strong rounded-3xl p-5 animate-fade-up">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="text-display text-lg font-bold inline-flex items-center gap-2">
              <Trophy className="h-5 w-5 text-yellow-400" /> Niveau & Badges
            </h2>
            <span className="pill bg-white/5 px-3 py-1 text-xs">
              Niveau <strong className="text-cyan-neon">{xpRow?.level ?? 1}</strong> · {xpRow?.xp ?? 0} XP
            </span>
          </div>
          {(() => {
            const xp = xpRow?.xp ?? 0;
            const lvl = xpRow?.level ?? 1;
            const xpForCurrent = 50 * (lvl - 1) ** 2;
            const xpForNext = 50 * lvl ** 2;
            const pct = Math.min(100, Math.max(0, ((xp - xpForCurrent) / (xpForNext - xpForCurrent)) * 100));
            return (
              <>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full gradient-cyber transition-all" style={{ width: `${pct}%` }} />
                </div>
                <div className="text-[11px] text-white/50 mt-1">
                  {Math.max(0, xpForNext - xp)} XP avant le niveau {lvl + 1}
                </div>
              </>
            );
          })()}
          <div className="mt-4 grid grid-cols-3 sm:grid-cols-6 gap-2">
            {Object.entries(BADGE_INFO).map(([code, info]) => {
              const unlocked = badges.some((b) => b.badge_code === code);
              return (
                <div key={code} title={info.desc}
                  className={`rounded-2xl p-2 text-center border transition ${
                    unlocked ? "border-cyan-neon/40 bg-cyan-neon/10 shadow-pink-glow" : "border-white/5 bg-white/5 opacity-40 grayscale"
                  }`}>
                  <div className="text-2xl">{info.icon}</div>
                  <div className="text-[10px] font-semibold mt-1 truncate">{info.label}</div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 text-[11px] text-white/50 inline-flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-pink-neon" /> +5 XP/film vu · +20 si terminé · +2/com · +1/note
          </div>
        </section>

        {/* Tabs */}
        <nav className="grid grid-cols-2 md:grid-cols-5 gap-2">
          {([
            { id: "infos", label: "Infos", icon: User },
            { id: "avatar", label: "Avatar", icon: ImageIcon },
            { id: "socials", label: "Réseaux", icon: Globe },
            { id: "notifications", label: "Notifs", icon: Bell },
            { id: "security", label: "Sécurité", icon: Lock },
          ] as const).map((t) => {
            const I = t.icon;
            const active = tab === t.id;
            return (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`pill h-11 px-3 inline-flex items-center justify-center gap-2 text-sm font-semibold transition-all ${
                  active ? "gradient-cyber text-white shadow-pink-glow" : "bg-white/5 hover:bg-white/10 text-white/80"
                }`}>
                <I className="h-4 w-4" /> {t.label}
              </button>
            );
          })}
        </nav>

        {/* Panels */}
        <section className="glass-strong rounded-3xl p-6 space-y-4 animate-fade-in">
          {tab === "infos" && (
            <>
              <h2 className="text-display text-xl font-bold">Mes informations</h2>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-white/60">Pseudo</label>
                <input value={pseudo} onChange={(e) => setPseudo(e.target.value)}
                  className="w-full mt-1 bg-black/30 border border-white/10 rounded-2xl px-4 h-11 text-sm outline-none focus:border-cyan-neon" />
                <p className="text-[11px] text-white/50 mt-1">
                  Entre 3 et 30 caractères. Tu peux changer ton pseudo <strong>1 fois tous les 30 jours</strong>.
                  {!canChangePseudo && <> Prochain changement dans <strong>{30 - daysSincePseudoChange}</strong> jour(s).</>}
                </p>
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-white/60">Email (non modifiable)</label>
                <input value={user.email ?? ""} readOnly
                  className="w-full mt-1 bg-black/20 border border-white/10 rounded-2xl px-4 h-11 text-sm text-white/60 outline-none" />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-white/60">Bio</label>
                <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={4} maxLength={280}
                  placeholder="Ajoute une bio pour personnaliser ton profil ✨"
                  className="w-full mt-1 bg-black/30 border border-white/10 rounded-2xl px-4 py-3 text-sm outline-none focus:border-cyan-neon resize-none" />
                <div className="text-[10px] text-white/40 text-right">{bio.length}/280</div>
              </div>
              <button onClick={saveInfos} disabled={busy}
                className="w-full pill gradient-cyber h-12 inline-flex items-center justify-center gap-2 font-semibold text-white shadow-pink-glow disabled:opacity-50">
                <Save className="h-4 w-4" /> Enregistrer
              </button>
            </>
          )}

          {tab === "avatar" && (
            <>
              <h2 className="text-display text-xl font-bold">Mon avatar</h2>
              <div className="flex flex-col items-center gap-4">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="" className="h-32 w-32 rounded-3xl object-cover shadow-pink-glow" />
                ) : (
                  <div className="h-32 w-32 rounded-3xl gradient-cyber flex items-center justify-center text-6xl font-extrabold text-white">{initial}</div>
                )}
                <label className="pill h-11 px-4 bg-white/5 hover:bg-white/10 inline-flex items-center gap-2 text-sm font-semibold cursor-pointer">
                  <Upload className="h-4 w-4" /> {busy ? "Envoi…" : "Téléverser une image"}
                  <input type="file" accept="image/*" className="hidden" onChange={onAvatarFile} disabled={busy} />
                </label>
                <div className="w-full">
                  <label className="text-xs font-semibold uppercase tracking-wider text-white/60">Ou colle une URL</label>
                  <div className="flex gap-2 mt-1">
                    <input value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder="https://…"
                      className="flex-1 bg-black/30 border border-white/10 rounded-2xl px-4 h-11 text-sm outline-none focus:border-cyan-neon" />
                    <button onClick={() => saveAvatar(avatarUrl)} className="pill h-11 px-4 gradient-cyber text-white text-sm font-semibold">OK</button>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === "socials" && (
            <>
              <h2 className="text-display text-xl font-bold">Mes réseaux sociaux</h2>
              {(["twitter", "instagram", "telegram", "discord", "tiktok", "youtube"] as const).map((k) => (
                <div key={k}>
                  <label className="text-xs font-semibold uppercase tracking-wider text-white/60">{k}</label>
                  <input
                    value={socials[k] ?? ""}
                    onChange={(e) => setSocials({ ...socials, [k]: e.target.value })}
                    placeholder={`@pseudo ou lien ${k}`}
                    className="w-full mt-1 bg-black/30 border border-white/10 rounded-2xl px-4 h-11 text-sm outline-none focus:border-cyan-neon" />
                </div>
              ))}
              <button onClick={saveSocials} disabled={busy}
                className="w-full pill gradient-cyber h-12 inline-flex items-center justify-center gap-2 font-semibold text-white shadow-pink-glow disabled:opacity-50">
                <Save className="h-4 w-4" /> Enregistrer
              </button>
            </>
          )}
          {tab === "notifications" && (
            <>
              <h2 className="text-display text-xl font-bold">Notifications push</h2>
              <p className="text-sm text-white/60">Reçois des alertes directement sur ton appareil, même quand NoirFlix est fermé.</p>
              <PushNotificationToggle />
            </>
          )}


          {tab === "security" && (
            <>
              <h2 className="text-display text-xl font-bold">Sécurité</h2>
              <p className="text-sm text-white/60">Change ton mot de passe. Min. 8 caractères.</p>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-white/60">Nouveau mot de passe</label>
                <input type="password" value={pwd} onChange={(e) => setPwd(e.target.value)}
                  className="w-full mt-1 bg-black/30 border border-white/10 rounded-2xl px-4 h-11 text-sm outline-none focus:border-cyan-neon" />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-white/60">Confirmer</label>
                <input type="password" value={pwd2} onChange={(e) => setPwd2(e.target.value)}
                  className="w-full mt-1 bg-black/30 border border-white/10 rounded-2xl px-4 h-11 text-sm outline-none focus:border-cyan-neon" />
              </div>
              <button onClick={changePassword} disabled={busy}
                className="w-full pill gradient-cyber h-12 inline-flex items-center justify-center gap-2 font-semibold text-white shadow-pink-glow disabled:opacity-50">
                <Lock className="h-4 w-4" /> Changer le mot de passe
              </button>
              <div className="pt-4 border-t border-white/10">
                <Link to="/mes-connexions" className="text-sm text-cyan-neon hover:underline">→ Voir mes connexions récentes</Link>
              </div>
            </>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
