import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Users } from "lucide-react";

export const Route = createFileRoute("/communaute")({
  head: () => ({ meta: [{ title: "Communauté — NoirFlix" }] }),
  component: Page,
});

type P = { id: string; display_name: string | null; avatar_url: string | null; created_at: string };

function Page() {
  const [users, setUsers] = useState<P[] | null>(null);
  useEffect(() => {
    supabase.from("profiles").select("id,display_name,avatar_url,created_at").order("created_at", { ascending: false }).limit(120)
      .then(({ data }) => setUsers((data as P[]) ?? []));
  }, []);
  return (
    <main className="pt-28 pb-20 px-4 md:px-6 max-w-5xl mx-auto">
      <header className="mb-6 animate-fade-up">
        <div className="inline-flex items-center gap-2 tag mb-3"><Users className="h-3.5 w-3.5" /> Communauté</div>
        <h1 className="text-display text-3xl md:text-4xl font-extrabold">
          <span className="text-gradient-neon">Membres</span> de NoirFlix
        </h1>
      </header>
      {users === null ? <div className="text-white/50">Chargement…</div> : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {users.map((u) => (
            <div key={u.id} className="glass rounded-2xl p-4 text-center">
              {u.avatar_url ? (
                <img src={u.avatar_url} alt="" className="h-14 w-14 rounded-full mx-auto object-cover" />
              ) : (
                <div className="h-14 w-14 rounded-full mx-auto gradient-cyber flex items-center justify-center text-white font-bold">
                  {(u.display_name ?? "U")[0].toUpperCase()}
                </div>
              )}
              <div className="mt-2 text-sm font-semibold truncate">{u.display_name ?? "Anonyme"}</div>
              <div className="text-[10px] text-white/40">depuis {new Date(u.created_at).toLocaleDateString("fr-FR")}</div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
