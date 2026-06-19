import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { MessageSquare, Search, ChevronRight, Inbox } from "lucide-react";

export const Route = createFileRoute("/messages")({
  head: () => ({ meta: [{ title: "Messages privés — NoirFlix" }] }),
  component: Page,
});

type DM = { id: string; sender_id: string; recipient_id: string; content: string; created_at: string; read_at: string | null };
type Profile = { id: string; display_name: string | null; avatar_url: string | null };

function Page() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [convos, setConvos] = useState<{ other: Profile; last: DM; unread: number }[]>([]);
  const [allProfiles, setAllProfiles] = useState<Profile[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      setLoading(true);
      const { data: msgs } = await supabase
        .from("direct_messages")
        .select("*")
        .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
        .order("created_at", { ascending: false })
        .limit(500);

      const list = (msgs as DM[]) ?? [];
      const byOther = new Map<string, { last: DM; unread: number }>();
      for (const m of list) {
        const other = m.sender_id === user.id ? m.recipient_id : m.sender_id;
        const cur = byOther.get(other);
        if (!cur) byOther.set(other, { last: m, unread: 0 });
        if (m.recipient_id === user.id && !m.read_at) {
          const e = byOther.get(other)!;
          e.unread += 1;
        }
      }
      const ids = [...byOther.keys()];
      if (ids.length) {
        const { data: profs } = await supabase.from("profiles").select("id,display_name,avatar_url").in("id", ids);
        const map = new Map<string, Profile>(((profs as Profile[]) ?? []).map((p) => [p.id, p]));
        const items = ids.map((id) => ({
          other: map.get(id) ?? { id, display_name: "Utilisateur", avatar_url: null },
          last: byOther.get(id)!.last,
          unread: byOther.get(id)!.unread,
        }));
        setConvos(items);
      } else {
        setConvos([]);
      }
      setLoading(false);
    };
    load();

    const ch = supabase
      .channel("dm-inbox-" + user.id)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "direct_messages" }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user]);

  const openSearch = async (q: string) => {
    setSearch(q);
    if (q.trim().length < 2) { setAllProfiles([]); return; }
    const { data } = await supabase
      .from("profiles")
      .select("id,display_name,avatar_url")
      .ilike("display_name", `%${q.trim()}%`)
      .neq("id", user?.id ?? "")
      .limit(20);
    setAllProfiles((data as Profile[]) ?? []);
  };

  const filtered = useMemo(() => {
    if (!search.trim()) return convos;
    return convos.filter((c) => (c.other.display_name ?? "").toLowerCase().includes(search.toLowerCase()));
  }, [convos, search]);

  if (!user) {
    return (
      <main className="pt-28 pb-20 px-4 max-w-md mx-auto text-center">
        <Inbox className="h-10 w-10 mx-auto text-cyan-neon mb-3" />
        <h1 className="text-display text-2xl font-extrabold mb-2">Messages privés</h1>
        <p className="text-white/60 text-sm mb-5">Connecte-toi pour discuter en privé avec d'autres membres.</p>
        <Link to="/auth" className="pill gradient-cyber px-6 py-3 inline-block text-sm font-semibold text-white">Se connecter</Link>
      </main>
    );
  }

  return (
    <main className="pt-24 pb-20 px-3 md:px-6 max-w-3xl mx-auto">
      <header className="mb-5">
        <div className="inline-flex items-center gap-2 tag mb-2"><MessageSquare className="h-3.5 w-3.5" /> Messagerie</div>
        <h1 className="text-display text-3xl md:text-4xl font-extrabold"><span className="text-gradient-neon">Messages</span> privés</h1>
        <p className="text-white/60 text-sm mt-2">Discute en tête-à-tête avec les autres membres NoirFlix. Personne d'autre ne voit ces messages.</p>
      </header>

      <div className="glass-strong pill flex items-center gap-2 px-4 h-12 mb-4">
        <Search className="h-4 w-4 text-white/40" />
        <input
          value={search}
          onChange={(e) => openSearch(e.target.value)}
          placeholder="Rechercher un membre ou une conversation…"
          className="bg-transparent outline-none flex-1 text-sm"
        />
      </div>

      {search.trim().length >= 2 && allProfiles.length > 0 && (
        <div className="glass rounded-2xl p-2 mb-4">
          <div className="text-[10px] uppercase tracking-wider text-white/40 px-3 py-2">Démarrer une conversation</div>
          {allProfiles.map((p) => (
            <button
              key={p.id}
              onClick={() => navigate({ to: "/messages/$userId", params: { userId: p.id } })}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/5 text-left"
            >
              <Avatar p={p} />
              <span className="text-sm flex-1">{p.display_name || "Utilisateur"}</span>
              <ChevronRight className="h-4 w-4 text-white/30" />
            </button>
          ))}
        </div>
      )}

      <div className="glass rounded-3xl p-2">
        {loading ? (
          <div className="text-white/40 text-sm text-center py-10">Chargement…</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 px-4">
            <Inbox className="h-10 w-10 mx-auto text-white/30 mb-3" />
            <div className="font-semibold mb-1">Aucune conversation</div>
            <p className="text-xs text-white/50">Cherche un membre ci-dessus pour lui envoyer ton premier message.</p>
          </div>
        ) : (
          filtered.map(({ other, last, unread }) => (
            <button
              key={other.id}
              onClick={() => navigate({ to: "/messages/$userId", params: { userId: other.id } })}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-2xl hover:bg-white/5 text-left transition-colors"
            >
              <Avatar p={other} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold truncate">{other.display_name || "Utilisateur"}</span>
                  <span className="text-[10px] text-white/40 shrink-0">
                    {new Date(last.created_at).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-white/50 truncate flex-1">
                    {last.sender_id === user.id ? "Toi : " : ""}{last.content}
                  </span>
                  {unread > 0 && (
                    <span className="shrink-0 pill bg-pink-neon text-black text-[10px] font-bold px-2 py-0.5">{unread}</span>
                  )}
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </main>
  );
}

function Avatar({ p }: { p: Profile }) {
  const letter = (p.display_name?.[0] ?? "?").toUpperCase();
  return p.avatar_url ? (
    <img src={p.avatar_url} alt="" className="h-11 w-11 rounded-full object-cover" />
  ) : (
    <div className="h-11 w-11 rounded-full gradient-cyber flex items-center justify-center text-sm font-bold text-white shrink-0">{letter}</div>
  );
}
