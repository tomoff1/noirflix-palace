import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Sparkles } from "lucide-react";

export function nextLevelXp(level: number) {
  return 50 * level * level; // inverse of floor(sqrt(xp/50))+1
}

export function LevelBadge({ compact = false }: { compact?: boolean }) {
  const { user } = useAuth();
  const [xp, setXp] = useState(0);
  const [level, setLevel] = useState(1);

  useEffect(() => {
    if (!user) return;
    supabase.from("user_xp").select("xp, level").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => {
        if (data) { setXp(data.xp ?? 0); setLevel(data.level ?? 1); }
      });
  }, [user]);

  if (!user) return null;
  const next = nextLevelXp(level);
  const pct = Math.min(100, Math.round((xp / next) * 100));

  if (compact) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/5 ring-1 ring-white/10 text-xs font-bold">
        <Sparkles className="h-3 w-3 text-[var(--neon-cyan)]" /> Lv.{level}
      </span>
    );
  }

  return (
    <div className="glass-strong rounded-2xl p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[var(--neon-cyan)]" />
          <span className="font-bold">Niveau {level}</span>
        </div>
        <span className="text-xs text-white/60">{xp} / {next} XP</span>
      </div>
      <div className="h-2 rounded-full bg-white/5 overflow-hidden">
        <div className="h-full gradient-cyber transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export const BADGES: Record<string, { label: string; emoji: string; desc: string }> = {
  cinephile: { label: "Cinéphile", emoji: "🎬", desc: "10 films regardés" },
  marathon: { label: "Marathon", emoji: "🏃", desc: "50 films regardés" },
  critique: { label: "Critique", emoji: "✍️", desc: "20 commentaires" },
  level_5: { label: "Niveau 5", emoji: "⭐", desc: "Niveau 5 atteint" },
  level_10: { label: "Niveau 10", emoji: "🌟", desc: "Niveau 10 atteint" },
  pionnier: { label: "Pionnier", emoji: "🚀", desc: "Top 10 des inscrits" },
};
