import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield, Check, X, Globe, Monitor } from "lucide-react";

export const Route = createFileRoute("/mes-connexions")({
  component: MesConnexions,
  head: () => ({
    meta: [
      { title: "Mes connexions — NoirFlix" },
      { name: "description", content: "Historique de tes connexions sur NoirFlix." },
    ],
  }),
});

type Attempt = {
  id: string;
  created_at: string;
  success: boolean;
  ip_address: string | null;
  user_agent: string | null;
};

function MesConnexions() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<Attempt[]>([]);
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate({ to: "/auth" });
      return;
    }
    (async () => {
      const email = user.email?.toLowerCase();
      if (!email) return;
      const { data } = await supabase
        .from("login_attempts")
        .select("*")
        .eq("email", email)
        .order("created_at", { ascending: false })
        .limit(50);
      setItems((data ?? []) as Attempt[]);
      setBusy(false);
    })();
  }, [user, loading, navigate]);

  const parseUA = (ua: string | null) => {
    if (!ua) return "Inconnu";
    if (/iPhone|iPad/i.test(ua)) return "iOS";
    if (/Android/i.test(ua)) return "Android";
    if (/Mac OS X/i.test(ua)) return "Mac";
    if (/Windows/i.test(ua)) return "Windows";
    if (/Linux/i.test(ua)) return "Linux";
    return "Autre";
  };

  const successCount = items.filter((i) => i.success).length;
  const failCount = items.length - successCount;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 md:px-10 pt-32 pb-20">
        <div className="flex items-center gap-3 mb-2">
          <Shield className="h-6 w-6 text-pink-neon" />
          <h1 className="text-display text-3xl md:text-4xl tracking-wide">Mes connexions</h1>
        </div>
        <p className="text-sm text-white/60 mb-8">
          Historique des 50 dernières tentatives de connexion à ton compte.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
          <Card className="p-4 glass">
            <div className="text-xs text-white/60">Total</div>
            <div className="text-2xl font-bold">{items.length}</div>
          </Card>
          <Card className="p-4 glass">
            <div className="text-xs text-white/60">Réussies</div>
            <div className="text-2xl font-bold text-emerald-400">{successCount}</div>
          </Card>
          <Card className="p-4 glass">
            <div className="text-xs text-white/60">Échouées</div>
            <div className="text-2xl font-bold text-red-400">{failCount}</div>
          </Card>
        </div>

        {busy ? (
          <p className="text-white/50 text-sm">Chargement…</p>
        ) : items.length === 0 ? (
          <Card className="p-8 glass text-center text-white/60">Aucune tentative enregistrée.</Card>
        ) : (
          <div className="space-y-2">
            {items.map((it) => (
              <Card key={it.id} className="p-3 glass flex items-center gap-3">
                <div className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 ${
                  it.success ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
                }`}>
                  {it.success ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">
                    {it.success ? "Connexion réussie" : "Échec de connexion"}
                  </div>
                  <div className="text-xs text-white/60 flex flex-wrap gap-x-3 gap-y-1 mt-0.5">
                    <span>{new Date(it.created_at).toLocaleString("fr-FR")}</span>
                    <span className="flex items-center gap-1"><Globe className="h-3 w-3" /> {it.ip_address ?? "IP inconnue"}</span>
                    <span className="flex items-center gap-1"><Monitor className="h-3 w-3" /> {parseUA(it.user_agent)}</span>
                  </div>
                </div>
                {!it.success && <Badge variant="destructive">échec</Badge>}
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
