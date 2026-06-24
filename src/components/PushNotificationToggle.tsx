import { useEffect, useState } from "react";
import { Bell, BellOff, Send, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import {
  isPushSupported,
  getCurrentSubscription,
  getPushPermissionState,
  subscribeToPush,
  unsubscribeFromPush,
} from "@/lib/push-client";
import { sendTestPush } from "@/lib/push.functions";

export function PushNotificationToggle() {
  const [supported, setSupported] = useState(true);
  const [enabled, setEnabled] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const ok = isPushSupported();
    setSupported(ok);
    if (!ok) return;
    (async () => {
      setPermission(await getPushPermissionState());
      setEnabled(!!(await getCurrentSubscription()));
    })();
  }, []);

  async function toggle() {
    setBusy(true);
    try {
      if (enabled) {
        await unsubscribeFromPush();
        setEnabled(false);
        toast.success("Notifications désactivées");
      } else {
        const res = await subscribeToPush();
        if (!res.ok) {
          toast.error(res.reason);
        } else {
          setEnabled(true);
          setPermission("granted");
          toast.success("Notifications activées ✨");
        }
      }
    } catch (e: any) {
      toast.error(e?.message ?? "Erreur");
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setBusy(true);
    try {
      await sendTestPush();
      toast.success("Notification de test envoyée");
    } catch (e: any) {
      toast.error(e?.message ?? "Erreur");
    } finally {
      setBusy(false);
    }
  }

  if (!supported) {
    return (
      <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-amber-200">
          Ton navigateur ne supporte pas les notifications push. Essaie Chrome, Firefox ou Edge sur ordinateur, ou installe l'app sur ton téléphone.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-black/30 border border-white/10 p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className={`h-10 w-10 rounded-2xl flex items-center justify-center ${enabled ? "gradient-cyber shadow-pink-glow" : "bg-white/5"}`}>
            {enabled ? <Bell className="h-5 w-5 text-white" /> : <BellOff className="h-5 w-5 text-white/60" />}
          </div>
          <div className="flex-1">
            <div className="font-semibold text-sm">Notifications push</div>
            <div className="text-xs text-white/60">
              {enabled
                ? "Tu reçois les nouveaux films, messages et réponses."
                : "Active pour être prévenu en temps réel."}
            </div>
          </div>
        </div>

        {permission === "denied" && (
          <div className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl p-3">
            Les notifications sont bloquées dans les réglages du navigateur. Autorise-les pour ce site puis recharge la page.
          </div>
        )}

        <button
          onClick={toggle}
          disabled={busy || permission === "denied"}
          className={`w-full pill h-11 inline-flex items-center justify-center gap-2 text-sm font-semibold transition-all ${
            enabled ? "bg-white/10 hover:bg-white/15 text-white" : "gradient-cyber text-white shadow-pink-glow"
          } disabled:opacity-50`}
        >
          {enabled ? <BellOff className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
          {busy ? "…" : enabled ? "Désactiver" : "Activer les notifications"}
        </button>

        {enabled && (
          <button
            onClick={test}
            disabled={busy}
            className="w-full pill h-10 inline-flex items-center justify-center gap-2 text-xs font-semibold bg-white/5 hover:bg-white/10 text-white/80 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" /> Envoyer un test
          </button>
        )}
      </div>

      <ul className="text-xs text-white/60 space-y-1.5 px-1">
        <li>🎬 Nouveau film ou série ajouté</li>
        <li>💬 Réponse à un de tes commentaires</li>
        <li>📩 Nouveau message direct</li>
        <li>📢 Annonces officielles</li>
      </ul>
    </div>
  );
}
