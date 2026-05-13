import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { PillNavbar } from "@/components/PillNavbar";
import { Footer } from "@/components/Footer";
import { Plus, Trash2, Globe, Lock, ListPlus, Pencil } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/mes-listes")({
  head: () => ({ meta: [{ title: "Mes listes — NoirFlix" }] }),
  component: MyListsPage,
});

type Wl = { id: string; name: string; emoji: string | null; is_public: boolean; created_at: string };

function MyListsPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [lists, setLists] = useState<(Wl & { count: number })[]>([]);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("⭐");

  useEffect(() => {
    if (loading) return;
    if (!user) { navigate({ to: "/auth" }); return; }
    load();
  }, [user, loading]);

  const load = async () => {
    const { data } = await supabase.from("watchlists").select("*").eq("user_id", user!.id).order("created_at", { ascending: false });
    const ls = (data as Wl[]) ?? [];
    const counts = await Promise.all(
      ls.map((l) => supabase.from("watchlist_items").select("*", { count: "exact", head: true }).eq("watchlist_id", l.id).then((r) => r.count ?? 0))
    );
    setLists(ls.map((l, i) => ({ ...l, count: counts[i] })));
  };

  const create = async () => {
    if (!name.trim()) return;
    const { error } = await supabase.from("watchlists").insert({ user_id: user!.id, name: name.trim(), emoji });
    if (error) return toast.error(error.message);
    setName(""); setEmoji("⭐"); load();
  };

  const togglePublic = async (l: Wl) => {
    await supabase.from("watchlists").update({ is_public: !l.is_public }).eq("id", l.id);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Supprimer cette liste ?")) return;
    await supabase.from("watchlists").delete().eq("id", id);
    load();
  };

  return (
    <div className="min-h-screen pb-20">
      <PillNavbar />
      <div className="pt-28 px-4 md:px-6 max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <ListPlus className="h-7 w-7 text-[var(--neon-cyan)]" />
          <h1 className="text-3xl md:text-4xl font-bold">Mes listes</h1>
        </div>

        <div className="glass-strong rounded-2xl p-4 mb-8 flex flex-col sm:flex-row gap-2">
          <input
            value={emoji} onChange={(e) => setEmoji(e.target.value.slice(0, 2))}
            className="w-16 text-center text-xl bg-white/5 rounded-xl px-2 py-2 outline-none ring-1 ring-white/10"
          />
          <input
            value={name} onChange={(e) => setName(e.target.value)}
            placeholder="Nom de la liste (ex. À voir absolument)"
            className="flex-1 bg-white/5 rounded-xl px-3 py-2 outline-none ring-1 ring-white/10 focus:ring-[var(--neon-cyan)]/40"
          />
          <button onClick={create} className="pill px-5 gradient-cyber text-white font-bold inline-flex items-center gap-1">
            <Plus className="h-4 w-4" /> Créer
          </button>
        </div>

        {lists.length === 0 ? (
          <p className="text-white/60 text-center py-12">Aucune liste pour l'instant. Crée ta première liste ci-dessus !</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {lists.map((l) => (
              <div key={l.id} className="glass-strong rounded-2xl p-4 hover:ring-1 hover:ring-[var(--neon-cyan)]/30 transition">
                <Link to="/mes-listes/$id" params={{ id: l.id }} className="block">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-3xl">{l.emoji ?? "⭐"}</span>
                    <div className="flex-1">
                      <div className="font-bold text-lg">{l.name}</div>
                      <div className="text-xs text-white/60">{l.count} film{l.count > 1 ? "s" : ""}</div>
                    </div>
                  </div>
                </Link>
                <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/10">
                  <button onClick={() => togglePublic(l)} className="text-xs px-3 py-1 rounded-full bg-white/5 hover:bg-white/10 inline-flex items-center gap-1">
                    {l.is_public ? <><Globe className="h-3 w-3" /> Publique</> : <><Lock className="h-3 w-3" /> Privée</>}
                  </button>
                  {l.is_public && (
                    <button
                      onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/mes-listes/${l.id}`); toast.success("Lien copié"); }}
                      className="text-xs px-3 py-1 rounded-full bg-white/5 hover:bg-white/10"
                    >Copier lien</button>
                  )}
                  <button onClick={() => remove(l.id)} className="ml-auto text-xs px-2 py-1 rounded-full bg-white/5 hover:bg-red-500/20 text-red-300">
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
