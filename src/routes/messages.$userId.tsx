import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { ArrowLeft, Flag, Send, Shield } from "lucide-react";
import { toast } from "sonner";
import { ReportDialog } from "@/components/ReportDialog";

export const Route = createFileRoute("/messages/$userId")({
  head: () => ({ meta: [{ title: "Conversation — NoirFlix" }] }),
  component: Page,
});

type DM = { id: string; sender_id: string; recipient_id: string; content: string; created_at: string; read_at: string | null };
type Profile = { id: string; display_name: string | null; avatar_url: string | null };

function Page() {
  const { user } = useAuth();
  const { userId: otherId } = useParams({ from: "/messages/$userId" });
  const [msgs, setMsgs] = useState<DM[]>([]);
  const [other, setOther] = useState<Profile | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const lastSent = useRef(0);

  useEffect(() => {
    if (!user || !otherId) return;
    let mounted = true;

    const load = async () => {
      const [{ data: profile }, { data: messages }] = await Promise.all([
        supabase.from("profiles").select("id,display_name,avatar_url").eq("id", otherId).maybeSingle(),
        supabase
          .from("direct_messages")
          .select("*")
          .or(`and(sender_id.eq.${user.id},recipient_id.eq.${otherId}),and(sender_id.eq.${otherId},recipient_id.eq.${user.id})`)
          .order("created_at", { ascending: true })
          .limit(500),
      ]);
      if (!mounted) return;
      setOther((profile as Profile) ?? { id: otherId, display_name: "Utilisateur", avatar_url: null });
      setMsgs((messages as DM[]) ?? []);
      // mark unread as read
      const unread = ((messages as DM[]) ?? []).filter((m) => m.recipient_id === user.id && !m.read_at).map((m) => m.id);
      if (unread.length) {
        await supabase.from("direct_messages").update({ read_at: new Date().toISOString() }).in("id", unread);
      }
    };
    load();

    const ch = supabase
      .channel(`dm-${[user.id, otherId].sort().join("-")}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "direct_messages" }, (payload) => {
        const m = payload.new as DM;
        const related = (m.sender_id === user.id && m.recipient_id === otherId) || (m.sender_id === otherId && m.recipient_id === user.id);
        if (!related) return;
        setMsgs((arr) => (arr.some((x) => x.id === m.id) ? arr : [...arr, m]));
        if (m.recipient_id === user.id) {
          supabase.from("direct_messages").update({ read_at: new Date().toISOString() }).eq("id", m.id);
        }
      })
      .subscribe();
    return () => { mounted = false; supabase.removeChannel(ch); };
  }, [user, otherId]);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs.length]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const now = Date.now();
    if (now - lastSent.current < 800) return;
    const t = text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "").trim();
    if (!t) return;
    if (t.length > 2000) return toast.error("Message trop long");
    lastSent.current = now;
    setText("");
    setSending(true);
    const { error } = await supabase.from("direct_messages").insert({
      sender_id: user.id,
      recipient_id: otherId,
      content: t.slice(0, 2000),
    });
    setSending(false);
    if (error) toast.error(error.message);
  };

  if (!user) {
    return (
      <main className="pt-28 pb-20 px-4 max-w-md mx-auto text-center">
        <h1 className="text-2xl font-extrabold mb-3">Connecte-toi</h1>
        <Link to="/auth" className="pill gradient-cyber px-6 py-3 inline-block text-sm font-semibold text-white">Se connecter</Link>
      </main>
    );
  }

  const letter = (other?.display_name?.[0] ?? "?").toUpperCase();

  return (
    <main className="pt-24 pb-3 px-3 md:px-6 max-w-3xl mx-auto h-screen flex flex-col">
      <header className="mb-3 shrink-0 flex items-center gap-3">
        <Link to="/messages" className="pill glass-strong h-10 w-10 inline-flex items-center justify-center hover:bg-white/10">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        {other?.avatar_url ? (
          <img src={other.avatar_url} alt="" className="h-11 w-11 rounded-full object-cover" />
        ) : (
          <div className="h-11 w-11 rounded-full gradient-cyber flex items-center justify-center text-sm font-bold text-white">{letter}</div>
        )}
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm truncate">{other?.display_name || "Utilisateur"}</div>
          <div className="text-[11px] text-white/40 inline-flex items-center gap-1"><Shield className="h-3 w-3" /> Conversation privée</div>
        </div>
        <button onClick={() => setReportOpen(true)} title="Signaler ce membre" className="pill glass-strong h-10 w-10 inline-flex items-center justify-center hover:bg-red-500/20 hover:text-red-400 shrink-0">
          <Flag className="h-4 w-4" />
        </button>
      </header>

      <ReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="user"
        targetId={otherId}
        targetLabel={other?.display_name || "Utilisateur"}
      />

      <div className="glass rounded-3xl flex-1 p-3 md:p-4 overflow-y-auto space-y-2 min-h-0">
        {msgs.length === 0 && (
          <div className="text-center py-12 text-white/40 text-sm">
            Aucun message — dis bonjour 👋
          </div>
        )}
        {msgs.map((m) => {
          const me = m.sender_id === user.id;
          return (
            <div key={m.id} className={`flex ${me ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[78%] flex flex-col ${me ? "items-end" : "items-start"}`}>
                <div className={`px-4 py-2.5 rounded-2xl text-sm break-words ${me ? "gradient-cyber text-white" : "glass-strong"}`}>
                  {m.content}
                </div>
                <div className="text-[10px] text-white/30 mt-0.5 px-2">
                  {new Date(m.created_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                  {me && m.read_at && " · Lu"}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      <form onSubmit={send} className="mt-3 glass-strong pill flex items-center gap-2 px-4 h-12 shrink-0">
        <input
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={2000}
          placeholder="Écrire un message privé…"
          className="bg-transparent outline-none flex-1 text-sm"
        />
        <button disabled={sending || !text.trim()} className="pill h-9 px-4 gradient-cyber text-white font-semibold text-xs inline-flex items-center gap-1.5 disabled:opacity-50">
          <Send className="h-3.5 w-3.5" /> Envoyer
        </button>
      </form>
    </main>
  );
}
