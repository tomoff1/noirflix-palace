import { useEffect, useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { MessageCircle, X, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { userChat } from "@/lib/user-ai.functions";
import { supabase } from "@/integrations/supabase/client";

type Msg = { role: "user" | "assistant"; content: string };

// Convertit "[uuid] "Titre"" en lien cliquable
function renderContent(text: string) {
  const re = /\[([0-9a-f-]{36})\]\s*"([^"]+)"/gi;
  const out: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(
      <Link key={i++} to="/movie/$id" params={{ id: m[1] }} className="text-primary underline font-semibold">
        {m[2]}
      </Link>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  // Fallback : aussi "Titre" entre guillemets simples
  return out.length ? out : [text];
}

export function UserChatBot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "assistant", content: "Salut 👋 Je suis Noiri, ton assistant cinéma. Dis-moi ton humeur ou un genre, je te trouve un film !" },
  ]);
  const send = useServerFn(userChat);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, open]);

  const submit = async () => {
    const t = input.trim();
    if (!t || busy) return;
    const next = [...msgs, { role: "user" as const, content: t }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setMsgs((m) => [...m, { role: "assistant", content: "Connecte-toi pour discuter avec moi 😊" }]);
        setBusy(false);
        return;
      }
      const { text } = await send({ data: { accessToken: session.access_token, messages: next.slice(-12) } });
      setMsgs((m) => [...m, { role: "assistant", content: text }]);
    } catch (e: any) {
      setMsgs((m) => [...m, { role: "assistant", content: "Oups, je n'arrive pas à répondre là. Réessaie ?" }]);
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        aria-label="Ouvrir l'assistant"
        className="fixed bottom-5 right-5 z-50 h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-red flex items-center justify-center hover:scale-105 transition"
      >
        <MessageCircle className="h-6 w-6" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 w-[min(380px,calc(100vw-2rem))] h-[min(560px,calc(100vh-6rem))] rounded-xl bg-card ring-1 ring-border shadow-2xl flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-primary/20 to-transparent border-b border-border">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-primary" />
          </div>
          <div>
            <div className="text-sm font-semibold">Noiri</div>
            <div className="text-xs text-muted-foreground">Assistant cinéma IA</div>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setOpen(false)}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
            <div
              className={
                m.role === "user"
                  ? "max-w-[85%] rounded-2xl rounded-br-sm bg-primary text-primary-foreground px-3 py-2 text-sm whitespace-pre-wrap"
                  : "max-w-[90%] text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap"
              }
            >
              {m.role === "assistant" ? renderContent(m.content) : m.content}
            </div>
          </div>
        ))}
        {busy && <div className="text-xs text-muted-foreground italic">Noiri réfléchit…</div>}
      </div>

      <div className="border-t border-border p-2 flex gap-2">
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder="Recommande-moi un thriller…"
          rows={1}
          className="resize-none min-h-10 max-h-32"
          maxLength={500}
        />
        <Button onClick={submit} disabled={busy || !input.trim()} size="icon" className="shrink-0">
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
