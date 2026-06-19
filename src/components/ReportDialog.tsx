import { useState } from "react";
import { Flag, Loader2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

type Props = {
  open: boolean;
  onClose: () => void;
  targetType: "user" | "message" | "bug" | "content" | "other";
  targetId?: string | null;
  targetLabel?: string;
};

const REASONS: Record<Props["targetType"], string[]> = {
  user: ["Harcèlement", "Insultes / haine", "Spam / arnaque", "Contenu sexuel non sollicité", "Faux compte / usurpation", "Autre"],
  message: ["Insulte / haine", "Spam", "Contenu choquant", "Harcèlement", "Autre"],
  bug: ["Lecteur vidéo", "Téléchargement", "Connexion / compte", "Email non reçu", "Erreur affichage", "Autre"],
  content: ["Lien cassé", "Film illégal", "Mauvaise catégorie", "Autre"],
  other: ["Autre"],
};

const LABEL: Record<Props["targetType"], string> = {
  user: "Signaler un membre",
  message: "Signaler ce message",
  bug: "Signaler un bug",
  content: "Signaler ce contenu",
  other: "Signaler",
};

export function ReportDialog({ open, onClose, targetType, targetId, targetLabel }: Props) {
  const { user } = useAuth();
  const reasons = REASONS[targetType];
  const [reason, setReason] = useState(reasons[0]);
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return toast.error("Connecte-toi pour signaler");
    if (!reason.trim()) return;
    setSending(true);
    const { error } = await supabase.from("reports").insert({
      reporter_id: user.id,
      target_type: targetType,
      target_id: targetId ?? null,
      reason: reason.slice(0, 120),
      details: details.slice(0, 4000) || null,
    });
    setSending(false);
    if (error) return toast.error(error.message);
    toast.success("Signalement envoyé. L'équipe va vérifier.");
    setDetails("");
    setReason(reasons[0]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-3" onClick={onClose}>
      <div className="glass-strong rounded-3xl w-full max-w-md p-5 sm:p-6" onClick={(e) => e.stopPropagation()}>
        <header className="flex items-start justify-between gap-3 mb-4">
          <div>
            <div className="inline-flex items-center gap-2 tag mb-2"><Flag className="h-3.5 w-3.5" /> Signalement</div>
            <h2 className="text-display text-xl font-extrabold">{LABEL[targetType]}</h2>
            {targetLabel && <p className="text-xs text-white/50 mt-1 truncate">Cible : {targetLabel}</p>}
          </div>
          <button onClick={onClose} aria-label="Fermer" className="h-9 w-9 rounded-full glass inline-flex items-center justify-center hover:bg-white/10">
            <X className="h-4 w-4" />
          </button>
        </header>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="text-xs text-white/60 mb-1 block">Raison</label>
            <select value={reason} onChange={(e) => setReason(e.target.value)} className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-cyan-neon">
              {reasons.map((r) => <option key={r} value={r} className="bg-black">{r}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-white/60 mb-1 block">Détails (optionnel)</label>
            <textarea value={details} onChange={(e) => setDetails(e.target.value)} maxLength={4000} rows={4} placeholder="Donne plus de contexte pour qu'on agisse vite…" className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm focus:outline-none focus:border-cyan-neon resize-none" />
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button type="button" onClick={onClose} className="flex-1 rounded-full glass-strong py-3 text-sm font-semibold hover:bg-white/10">Annuler</button>
            <button disabled={sending} className="flex-1 rounded-full bg-gradient-to-r from-pink-neon to-cyan-neon text-black font-bold py-3 text-sm disabled:opacity-50 inline-flex items-center justify-center gap-2">
              {sending ? <><Loader2 className="h-4 w-4 animate-spin" /> Envoi…</> : <><Flag className="h-4 w-4" /> Signaler</>}
            </button>
          </div>
          <p className="text-[10px] text-white/40 text-center">Tout signalement abusif peut entraîner la suspension de ton compte.</p>
        </form>
      </div>
    </div>
  );
}
