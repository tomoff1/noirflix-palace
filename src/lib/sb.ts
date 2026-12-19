const URL = (import.meta.env.VITE_SUPABASE_URL as string) || "";
const KEY = ((import.meta.env.VITE_SUPABASE_ANON_KEY || (import.meta.env as any).VITE_SUPABASE_PUBLISHABLE_KEY) as string) || "";
export async function sb(path: string) {
  return fetch(`${URL}/rest/v1/${path}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" } });
}
const LISTS = [
  "select=*&order=created_at.desc",
  "select=id,title,poster_url,year,genre,video_url,source_id&order=created_at.desc",
  "select=id,title,video_url",
  "select=id,video_url",
];
export async function fetchFilms(limit = 48, offset = 0) {
  for (const l of LISTS) {
    const r = await sb(`movies?${l}&limit=${limit}&offset=${offset}`);
    if (r.ok) return (await r.json()) as any[];
  }
  return [];
}
export async function fetchFilm(key: string) {
  const champ = key.includes("-") ? "id" : "source_id";
  for (const l of LISTS) {
    const base = l.split("&").filter((p) => !p.startsWith("order")).join("&");
    const r = await sb(`movies?${base}&${champ}=eq.${encodeURIComponent(key)}&limit=1`);
    if (r.ok) { const rows = (await r.json()) as any[]; if (rows[0]) return rows[0]; }
  }
  return null;
}
