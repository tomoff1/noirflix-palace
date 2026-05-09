import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { summarizeComments } from "@/lib/user-ai.functions";
import { supabase } from "@/integrations/supabase/client";

export function CommentsAISummary({ movieId, count }: { movieId: string; count: number }) {
  const [text, setText] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const run = useServerFn(summarizeComments);

  const generate = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setText("Connecte-toi pour générer un résumé."); return; }
      const res = await run({ data: { accessToken: session.access_token, movieId } });
      setText(res.text);
    } catch {
      setText("Impossible de générer le résumé.");
    } finally {
      setLoading(false);
    }
  };

  if (count < 2) return null;

  return (
    <div className="mb-4 p-4 rounded-lg gradient-card ring-1 ring-border">
      <div className="flex items-center justify-between mb-2 gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold">Synthèse IA des avis</span>
        </div>
        {!text && (
          <Button size="sm" variant="secondary" onClick={generate} disabled={loading}>
            {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : "Générer"}
          </Button>
        )}
      </div>
      {text && <p className="text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap">{text}</p>}
    </div>
  );
}
