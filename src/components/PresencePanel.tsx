import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

type Presence = { user_id: string; name: string; initial: string };

export function PresencePanel() {
  const { user } = useAuth();
  const [users, setUsers] = useState<Presence[]>([]);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!user) return;
    const name = (user.user_metadata as any)?.display_name || user.email?.split("@")[0] || "Invité";
    const channel = supabase.channel("global-presence", { config: { presence: { key: user.id } } });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState() as Record<string, Presence[]>;
        const list: Presence[] = [];
        for (const arr of Object.values(state)) if (arr[0]) list.push(arr[0]);
        setUsers(list);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({ user_id: user.id, name, initial: name[0]?.toUpperCase() ?? "U" });
        }
      });

    const id = setInterval(() => setTick((t) => t + 1), 10000);
    return () => { clearInterval(id); supabase.removeChannel(channel); };
  }, [user]);

  return (
    <div className="glass rounded-3xl p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="live-dot" />
          <h3 className="font-semibold text-sm">Utilisateurs actifs</h3>
        </div>
        <span className="tag text-pink-neon">{users.length} en ligne</span>
      </div>
      <div className="text-xs text-white/50 mb-3">Présence en temps réel <span className="text-white/30">· (actualisée toutes les 10 s)</span></div>
      <div className="flex flex-wrap gap-2">
        {users.length === 0 && <span className="text-xs text-white/40">Personne pour le moment…</span>}
        {users.slice(0, 30).map((u) => (
          <div key={u.user_id} className="relative" title={u.name}>
            <div className="h-9 w-9 rounded-full gradient-cyber flex items-center justify-center text-xs font-bold text-white">
              {u.initial}
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[var(--neon-green)] ring-2 ring-[var(--background)]" />
          </div>
        ))}
      </div>
      <div className="hidden">{tick}</div>
    </div>
  );
}
