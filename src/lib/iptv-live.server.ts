type XtreamLive = {
  stream_id: number;
  name?: string;
  stream_icon?: string;
  category_id?: string | number;
  category_name?: string;
};

type XtreamCategory = { category_id: string | number; category_name: string };

export type DirectChannel = {
  id: string;
  name: string;
  logo_url: string | null;
  stream_url: string;
  category: string | null;
};

function creds() {
  const url = process.env.IPTV_URL?.replace(/\/$/, "");
  const username = process.env.IPTV_USERNAME;
  const password = process.env.IPTV_PASSWORD;
  if (!url || !username || !password) throw new Error("Identifiants IPTV manquants");
  return { url, username, password };
}

async function call<T>(action: string): Promise<T> {
  const { url, username, password } = creds();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  const endpoint = `${url}/player_api.php?username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}&action=${action}`;
  const res = await fetch(endpoint, { headers: { "User-Agent": "Mozilla/5.0" }, signal: controller.signal })
    .finally(() => clearTimeout(timeout));
  if (!res.ok) throw new Error(`Le serveur IPTV a refusé ${action} (${res.status})`);
  return res.json() as Promise<T>;
}

export async function fetchLiveChannelsDirect(limit: number): Promise<DirectChannel[]> {
  const { url, username, password } = creds();
  const [streams, categories] = await Promise.all([
    call<XtreamLive[]>("get_live_streams"),
    call<XtreamCategory[]>("get_live_categories").catch(() => [] as XtreamCategory[]),
  ]);
  const catMap = new Map(categories.map((c) => [String(c.category_id), c.category_name]));
  return (Array.isArray(streams) ? streams : [])
    .slice(0, limit)
    .map((c) => ({
      id: String(c.stream_id),
      name: c.name || `Chaîne ${c.stream_id}`,
      logo_url: c.stream_icon || null,
      stream_url: `${url}/live/${username}/${password}/${c.stream_id}.m3u8`,
      category: c.category_name || catMap.get(String(c.category_id ?? "")) || null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
}
