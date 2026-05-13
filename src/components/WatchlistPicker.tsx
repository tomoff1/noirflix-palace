import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Check, ListPlus } from "lucide-react";
import { toast } from "sonner";

type Wl = { id: string; name: string; emoji: string | null };

export function WatchlistPicker({ movieId }: { movieId: string }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [lists, setLists] = useState<Wl[]>([]);
  const [inLists, setInLists] = useState<Set<string>>(new Set());
  const [newName, setNewName] = useState("");

  const load = async () => {
    if (!user) return;
    const { data: ls } = await supabase.from("watchlists").select("id, name, emoji").eq("user_id", user.id).order("created_at");
    setLists((ls as Wl[]) ?? []);
    const { data: items } = await supabase.from("watchlist_items").select("watchlist_id").eq("movie_id", movieId);
    setInLists(new Set((items ?? []).map((i: any) => i.watchlist_id)));
  };

  useEffect(() => { if (open) load(); }, [open, user, movieId]);

  const toggle = async (wlId: string) => {
    if (inLists.has(wlId)) {
      await supabase.from("watchlist_items").delete().eq("watchlist_id", wlId).eq("movie_id", movieId);
      setInLists((s) => { const n = new Set(s); n.delete(wlId); return n; });
    } else {
      const { error } = await supabase.from("watchlist_items").insert({ watchlist_id: wlId, movie_id: movieId });
      if (error) return toast.error(error.message);
      setInLists((s) => new Set(s).add(wlId));
    }
  };

  const create = async () => {
    if (!user || !newName.trim()) return;
    const { data, error } = await supabase.from("watchlists").insert({ user_id: user.id, name: newName.trim(), emoji: "⭐" }).select().single();
    if (error) return toast.error(error.message);
    setNewName("");
    await load();
    if (data) await toggle(data.id);
  };

  if (!user) return null;
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="pill h-12 px-5 glass text-white font-semibold inline-flex items-center gap-2 hover:bg-white/10"
      >
        <ListPlus className="h-4 w-4" /> Mes listes
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="glass-strong border-white/10">
          <DialogHeader><DialogTitle>Ajouter à une liste</DialogTitle></DialogHeader>
          <div className="space-y-2 max-h-72 overflow-auto">
            {lists.length === 0 && <p className="text-sm text-white/60">Aucune liste. Crées-en une !</p>}
            {lists.map((l) => {
              const inIt = inLists.has(l.id);
              return (
                <button
                  key={l.id}
                  onClick={() => toggle(l.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl transition ${inIt ? "bg-[var(--neon-cyan)]/10 ring-1 ring-[var(--neon-cyan)]/30" : "bg-white/5 hover:bg-white/10"}`}
                >
                  <span className="text-xl">{l.emoji ?? "⭐"}</span>
                  <span className="flex-1 text-left font-medium">{l.name}</span>
                  {inIt && <Check className="h-4 w-4 text-[var(--neon-cyan)]" />}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2 mt-3">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nouvelle liste…"
              className="flex-1 bg-white/5 rounded-xl px-3 py-2 text-sm outline-none ring-1 ring-white/10 focus:ring-[var(--neon-cyan)]/40"
            />
            <button onClick={create} className="pill px-4 gradient-cyber text-white font-bold text-sm inline-flex items-center gap-1">
              <Plus className="h-4 w-4" /> Créer
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
