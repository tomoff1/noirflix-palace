import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { MessageSquare, Send, Inbox } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/discussion")({
  head: () => ({ meta: [{ title: "Discussion — NoirFlix" }] }),
  component: Page,
});

type Msg = { id: string; user_id: string; content: string; created_at: string };
type Profile = { id: string; display_name: string | null };

function Page() {
  const { user } = useAuth();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [text, setText] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase.from("chat_messages").select("*").order("created_at", { ascending: true }).limit(200)
      .then(async ({ data }) => {
        const list = (data as Msg[]) ?? [];
        setMsgs(list);
        const ids = [...new Set(list.map((m) => m.user_id))];
        if (ids.length) {
          const { data: profs } = await supabase.from("profiles").select("id,display_name").in("id", ids);
          const map: Record<string, Profile> = {};
          (profs as Profile[] | null)?.forEach((p) => { map[p.id] = p; });
          setProfiles(map);
        }
      });

    const channel = supabase.channel("chat-room")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, async (payload) => {
        const m = payload.new as Msg;
        setMsgs((arr) => [...arr, m]);
        if (!profiles[m.user_id]) {
          const { data } = await supabase.from("profiles").select("id,display_name").eq("id", m.user_id).maybeSingle();
          if (data) setProfiles((p) => ({ ...p, [m.user_id]: data as Profile }));
        }
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_messages" }, (payload) => {
        setMsgs((arr) => arr.filter((m) => m.id !== (payload.old as Msg).id));
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  const lastSentRef = useRef(0);
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return toast.error("Connecte-toi");
    const now = Date.now();
    if (now - lastSentRef.current < 1500) return toast.error("Doucement…");
    const t = text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "").trim();
    if (!t) return;
    if (t.length > 500) return toast.error("Message trop long (max 500)");
    lastSentRef.current = now;
    setText("");
    const { error } = await supabase.from("chat_messages").insert({ user_id: user.id, content: t.slice(0, 500) });
    if (error) toast.error(error.message);
  };

  return (
    <main className="pt-24 pb-4 px-3 md:px-6 max-w-3xl mx-auto h-screen flex flex-col">
      <header className="mb-3 shrink-0 flex items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 tag mb-2"><MessageSquare className="h-3.5 w-3.5" /> Discussion</div>
          <h1 className="text-display text-2xl md:text-3xl font-extrabold"><span className="text-gradient-neon">Chat global</span></h1>
        </div>
        <Link to="/messages" className="pill glass-strong px-4 h-10 inline-flex items-center gap-2 text-xs font-semibold hover:bg-white/10 shrink-0">
          <Inbox className="h-3.5 w-3.5" /> Messages privés
        </Link>
      </header>

      <div className="glass rounded-3xl flex-1 p-3 md:p-4 overflow-y-auto space-y-2 min-h-0">
        {msgs.length === 0 && <div className="text-white/40 text-sm text-center py-12">Sois le premier à écrire 💬</div>}
        {msgs.map((m) => {
          const me = m.user_id === user?.id;
          const name = profiles[m.user_id]?.display_name ?? "Anonyme";
          return (
            <div key={m.id} className={`flex gap-2 ${me ? "flex-row-reverse" : ""}`}>
              {me ? (
                <div className="h-8 w-8 rounded-full gradient-cyber flex items-center justify-center text-xs font-bold text-white shrink-0">
                  {name[0]?.toUpperCase()}
                </div>
              ) : (
                <Link to="/messages/$userId" params={{ userId: m.user_id }} className="h-8 w-8 rounded-full gradient-cyber flex items-center justify-center text-xs font-bold text-white shrink-0 hover:scale-110 transition-transform" title={`Message privé à ${name}`}>
                  {name[0]?.toUpperCase()}
                </Link>
              )}
              <div className={`max-w-[75%] ${me ? "items-end" : "items-start"} flex flex-col`}>
                <div className="text-[10px] text-white/40 mb-0.5 px-1">{name} · {new Date(m.created_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</div>
                <div className={`px-4 py-2 rounded-2xl text-sm break-words ${me ? "gradient-cyber text-white" : "glass-strong"}`}>{m.content}</div>
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      {user ? (
        <form onSubmit={send} className="mt-3 glass-strong pill flex items-center gap-2 px-4 h-12 shrink-0">
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Écrire un message…" className="bg-transparent outline-none flex-1 text-sm" />
          <button className="pill h-9 px-4 gradient-cyber text-white font-semibold text-xs inline-flex items-center gap-1.5"><Send className="h-3.5 w-3.5" /> Envoyer</button>
        </form>
      ) : (
        <div className="mt-3 text-center"><Link to="/auth" className="pill gradient-cyber px-5 py-2 inline-block text-sm font-semibold text-white">Se connecter pour discuter</Link></div>
      )}
    </main>
  );
}
