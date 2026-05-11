import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { PillNavbar } from "@/components/PillNavbar";
import { Footer } from "@/components/Footer";
import { Copy, Share2, Users, Gift } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/inviter")({
  head: () => ({
    meta: [
      { title: "Inviter un ami — NoirFlix" },
      { name: "description", content: "Partage NoirFlix avec tes amis et suis tes invitations." },
    ],
  }),
  component: InvitePage,
});

function InvitePage() {
  const { user, loading } = useAuth();
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase.rpc("referral_count", { _user_id: user.id }).then(({ data }) => {
      setCount(typeof data === "number" ? data : Number(data ?? 0));
    });
  }, [user]);

  if (loading) return <div className="min-h-screen" />;

  if (!user) {
    return (
      <div className="min-h-screen pb-10">
        <PillNavbar />
        <main className="pt-28 px-4 max-w-xl mx-auto text-center space-y-4">
          <h1 className="text-display text-3xl font-bold">Connecte-toi pour obtenir ton lien d'invitation</h1>
          <Link to="/auth" className="pill gradient-cyber px-6 h-12 inline-flex items-center font-semibold text-white shadow-pink-glow">Se connecter</Link>
        </main>
        <Footer />
      </div>
    );
  }

  const link = `${typeof window !== "undefined" ? window.location.origin : "https://noirflixhub.life"}/?ref=${user.id}`;

  const copy = async () => {
    try { await navigator.clipboard.writeText(link); toast.success("Lien copié !"); } catch { toast.error("Impossible de copier"); }
  };

  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: "Rejoins-moi sur NoirFlix", text: "Films, apps & communauté gratuits 🎬", url: link }); } catch {}
    } else copy();
  };

  return (
    <div className="min-h-screen pb-10">
      <PillNavbar />
      <main className="pt-24 pb-10 px-4 md:px-6 max-w-3xl mx-auto space-y-6">
        <section className="text-center animate-fade-up space-y-3">
          <div className="inline-flex items-center gap-2 pill glass px-4 py-2 text-xs font-semibold tracking-wider text-white/80">
            <Gift className="h-3.5 w-3.5 text-pink-neon" /> Programme d'invitation
          </div>
          <h1 className="text-display text-4xl md:text-6xl font-extrabold leading-[0.95]">
            Invite tes <span className="text-gradient-neon">amis</span> 🎉
          </h1>
          <p className="text-white/70">Partage ton lien. Plus tu invites, plus la communauté grandit.</p>
        </section>

        <section className="glass-strong rounded-3xl p-6 space-y-4 shadow-pop">
          <label className="text-xs font-semibold uppercase tracking-wider text-white/60">Ton lien personnel</label>
          <div className="flex items-center gap-2">
            <input
              readOnly value={link}
              className="flex-1 bg-black/30 border border-white/10 rounded-2xl px-4 h-12 text-sm font-mono outline-none focus:border-cyan-neon"
              onFocus={(e) => e.currentTarget.select()}
            />
            <button onClick={copy} className="pill h-12 px-4 bg-white/5 hover:bg-white/10 inline-flex items-center gap-2 text-sm font-semibold">
              <Copy className="h-4 w-4" /> Copier
            </button>
          </div>
          <button onClick={share} className="w-full pill gradient-cyber h-12 inline-flex items-center justify-center gap-2 font-semibold text-white shadow-pink-glow">
            <Share2 className="h-4 w-4" /> Partager
          </button>
        </section>

        <section className="glass rounded-3xl p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl gradient-cyber flex items-center justify-center"><Users className="h-6 w-6 text-white" /></div>
            <div>
              <div className="text-xs uppercase tracking-wider text-white/50">Amis invités</div>
              <div className="text-display text-3xl font-extrabold text-gradient-neon">{count ?? "…"}</div>
            </div>
          </div>
          <span className="tag text-white/60 hidden sm:inline">Mis à jour en direct</span>
        </section>
      </main>
      <Footer />
    </div>
  );
}
