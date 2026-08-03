import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Navbar } from "@/components/Navbar";
import { Input } from "@/components/ui/input";
import { Tv, Search, Database, Radio, RefreshCw } from "lucide-react";
import { SmartVideoPlayer } from "@/components/SmartVideoPlayer";
import { listLiveChannelsDirect } from "@/lib/iptv-live.functions";

export const Route = createFileRoute("/live")({
  component: LivePage,
  head: () => ({
    meta: [
      { title: "Live TV — NoirFlix" },
      { name: "description", content: "Regarde toutes tes chaînes TV en direct sur NoirFlix." },
    ],
  }),
});

type Channel = {
  id: string;
  name: string;
  logo_url: string | null;
  stream_url: string;
  category: string | null;
};

function LivePage() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("all");
  const [current, setCurrent] = useState<Channel | null>(null);
  const [mode, setMode] = useState<"db" | "direct">("db");
  const [directError, setDirectError] = useState<string | null>(null);
  const fetchDirect = useServerFn(listLiveChannelsDirect);

  const mediaSrc = (url: string) => `/api/public/video-proxy?u=${encodeURIComponent(url)}`;

  const loadDb = useCallback(async () => {
    setLoading(true);
    setDirectError(null);
    const { data } = await supabase
      .from("live_channels")
      .select("id, name, logo_url, stream_url, category")
      .order("name", { ascending: true })
      .limit(2000);
    setChannels((data as Channel[]) || []);
    setLoading(false);
  }, []);

  const loadDirect = useCallback(async () => {
    setLoading(true);
    setDirectError(null);
    try {
      const res = await fetchDirect({ data: { limit: 1500 } });
      if (!res.ok) setDirectError(res.error ?? "Source IPTV injoignable");
      setChannels(res.channels as Channel[]);
    } catch (e) {
      setDirectError(String((e as Error)?.message ?? e));
      setChannels([]);
    }
    setLoading(false);
  }, [fetchDirect]);

  useEffect(() => {
    setCurrent(null);
    if (mode === "db") void loadDb();
    else void loadDirect();
  }, [mode, loadDb, loadDirect]);


  const categories = useMemo(() => {
    const s = new Set<string>();
    channels.forEach((c) => c.category && s.add(c.category));
    return ["all", ...Array.from(s).sort()];
  }, [channels]);

  const filtered = useMemo(() => {
    return channels.filter((c) => {
      if (cat !== "all" && c.category !== cat) return false;
      if (q && !c.name.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
  }, [channels, q, cat]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 pt-24 pb-16">
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <Tv className="h-7 w-7 text-primary" />
          <h1 className="text-3xl font-bold">Live TV</h1>
          <span className="text-sm text-muted-foreground">
            {channels.length} chaînes
          </span>
          <div className="ml-auto flex items-center gap-2">
            <div className="inline-flex rounded-full border border-border p-1">
              <button
                onClick={() => setMode("db")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${mode === "db" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                <Database className="h-3.5 w-3.5" /> Catalogue
              </button>
              <button
                onClick={() => setMode("direct")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${mode === "direct" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                <Radio className="h-3.5 w-3.5" /> Direct
              </button>
            </div>
            <button
              onClick={() => (mode === "db" ? void loadDb() : void loadDirect())}
              disabled={loading}
              aria-label="Rafraîchir la liste des chaînes"
              className="rounded-full border border-border p-2 text-muted-foreground hover:text-foreground disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {directError && (
          <div className="mb-6 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm">
            Source directe indisponible : {directError}
          </div>
        )}


        {current && (
          <div className="mb-8 rounded-2xl overflow-hidden border border-border bg-card">
            <div className="aspect-video bg-black">
              <SmartVideoPlayer key={current.id} src={mediaSrc(current.stream_url)} className="w-full h-full" />
            </div>
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {current.logo_url && (
                  <img src={current.logo_url} alt="" className="h-10 w-10 object-contain" />
                )}
                <div>
                  <div className="font-semibold">{current.name}</div>
                  {current.category && (
                    <div className="text-xs text-muted-foreground">{current.category}</div>
                  )}
                </div>
              </div>
              <button
                onClick={() => setCurrent(null)}
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                Fermer
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Rechercher une chaîne…"
              className="pl-9"
            />
          </div>
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            className="rounded-md border border-border bg-background px-3 py-2 text-sm"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === "all" ? "Toutes catégories" : c}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="text-muted-foreground">Chargement…</div>
        ) : filtered.length === 0 ? (
          <div className="text-muted-foreground">
            {mode === "direct"
              ? "Aucune chaîne renvoyée par la source directe."
              : "Aucune chaîne. Lance un import depuis l'admin → onglet Import IPTV, ou passe en mode Direct."}
          </div>

        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {filtered.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  setCurrent(c);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="group rounded-xl border border-border bg-card p-3 hover:border-primary transition text-left"
              >
                <div className="aspect-video bg-muted rounded-md flex items-center justify-center mb-2 overflow-hidden">
                  {c.logo_url ? (
                    <img
                      src={c.logo_url}
                      alt={c.name}
                      className="max-h-full max-w-full object-contain"
                      loading="lazy"
                    />
                  ) : (
                    <Tv className="h-8 w-8 text-muted-foreground" />
                  )}
                </div>
                <div className="text-sm font-medium truncate">{c.name}</div>
                {c.category && (
                  <div className="text-[10px] text-muted-foreground truncate">
                    {c.category}
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
