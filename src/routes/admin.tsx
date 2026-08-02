import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TmdbImportPanel } from "@/components/TmdbImportPanel";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  Trash2, Shield, ScrollText, AlertTriangle, BarChart3, Users, Tag, Film,
  Pencil, Eye, MessageSquare, Star, Ban, ShieldCheck, ShieldOff,
  Bot, Sparkles, Send, Wand2, Download as DLIcon, Inbox, Bell, Check, X,
  TrendingUp, Save, CheckSquare, Square, Activity, Globe, Flame,
} from "lucide-react";
import { toast } from "sonner";
import { logAdminAction } from "@/lib/admin-log";
import { CastManager } from "@/components/CastManager";
import { useServerFn } from "@tanstack/react-start";
import { adminChat, generateMovieMeta, moderateComment, telegramNotify } from "@/lib/admin-ai.functions";
import { runIptvImport, iptvStats } from "@/lib/iptv-import.functions";
import { stressTest, securityAudit } from "@/lib/security-test.functions";

export const Route = createFileRoute("/admin")({ component: Admin });

const emptyForm = {
  title: "", description: "", poster_url: "", backdrop_url: "", video_url: "",
  duration_minutes: "", release_year: "", category_id: "", featured: false,
  original_title: "", original_language: "", quality: "", file_size_gb: "",
  trailer_youtube_id: "",
};

function Admin() {
  const { user, isAdmin, loading } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState("dashboard");
  const [stats, setStats] = useState<any>(null);
  const [cats, setCats] = useState<any[]>([]);
  const [movies, setMovies] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [suspicious, setSuspicious] = useState<any[]>([]);
  const [recentAttempts, setRecentAttempts] = useState<any[]>([]);
  const [ddosStats, setDdosStats] = useState<any>(null);
  const [ddosSuspects, setDdosSuspects] = useState<any[]>([]);
  const [liveDdos, setLiveDdos] = useState(true);
  const [ddosUpdatedAt, setDdosUpdatedAt] = useState<Date | null>(null);
  const [stressBusy, setStressBusy] = useState(false);
  const [stressRes, setStressRes] = useState<any>(null);
  const [stressCfg, setStressCfg] = useState({ concurrency: 10, durationSec: 5 });
  const [auditBusy, setAuditBusy] = useState(false);
  const [auditRes, setAuditRes] = useState<any>(null);
  const runStress = useServerFn(stressTest);
  const runAudit = useServerFn(securityAudit);
  const [users, setUsers] = useState<any[]>([]);
  const [comments, setComments] = useState<any[]>([]);
  const [selectedComments, setSelectedComments] = useState<Set<string>>(new Set());

  const [form, setForm] = useState({ ...emptyForm });
  const [editId, setEditId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [makeAdminEmail, setMakeAdminEmail] = useState("");
  const [newCat, setNewCat] = useState({ name: "", slug: "" });

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadMessage, setUploadMessage] = useState("");
  const [movieSearch, setMovieSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");

  // === Downloads / Demandes / Notifications ===
  const emptyDl = {
    title: "", description: "", image_url: "", file_url: "",
    platform: "pc", category: "jeu", version: "", size_mb: "",
  };
  const [downloads, setDownloads] = useState<any[]>([]);
  const [dlForm, setDlForm] = useState({ ...emptyDl });
  const [dlEditId, setDlEditId] = useState<string | null>(null);
  const [dlUploading, setDlUploading] = useState(false);
  const [requests, setRequests] = useState<any[]>([]);
  const [notifs, setNotifs] = useState<any[]>([]);
  const [notifForm, setNotifForm] = useState({ title: "", body: "" });
  // Casting généré en attente d'insertion (lors de la création d'un nouveau film)
  const [pendingCast, setPendingCast] = useState<{ actor_name: string; role_name: string | null }[]>([]);
  // Mode "ajout en série" : garde catégorie/qualité/année après chaque ajout
  const [keepContext, setKeepContext] = useState(false);

  // Bulk movie editing
  const [selectedMovies, setSelectedMovies] = useState<Set<string>>(new Set());
  const [bulkCat, setBulkCat] = useState<string>("");
  const [bulkQuality, setBulkQuality] = useState<string>("");
  const [bulkFeatured, setBulkFeatured] = useState<"none" | "on" | "off">("none");
  // Advanced stats + category rename
  const [advStats, setAdvStats] = useState<any>(null);
  const [renameCatId, setRenameCatId] = useState<string | null>(null);
  const [renameCatValue, setRenameCatValue] = useState("");

  const chatFn = useServerFn(adminChat);
  const genFn = useServerFn(generateMovieMeta);
  const modFn = useServerFn(moderateComment);
  const tgFn = useServerFn(telegramNotify);
  const [chatMessages, setChatMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [genLoading, setGenLoading] = useState(false);
  const [modLoadingId, setModLoadingId] = useState<string | null>(null);
  const [tgText, setTgText] = useState("");

  const getToken = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("Non authentifié");
    return session.access_token;
  };

  const sendChat = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const next = [...chatMessages, { role: "user" as const, content: chatInput.trim() }];
    setChatMessages(next);
    setChatInput("");
    setChatLoading(true);
    try {
      const accessToken = await getToken();
      const { text } = await chatFn({ data: { accessToken, messages: next } });
      setChatMessages([...next, { role: "assistant", content: text }]);
    } catch (e: any) {
      toast.error(e?.message ?? "Erreur IA");
    } finally {
      setChatLoading(false);
    }
  };

  const generateDescription = async () => {
    if (!form.title.trim()) return toast.error("Saisis d'abord un titre");
    setGenLoading(true);
    try {
      const accessToken = await getToken();
      const out: any = await genFn({ data: { accessToken, title: form.title } });
      const lang = (out.original_language ?? "EN").toUpperCase();
      const footer = `\n\nLangue d'origine : ${lang} 🇫🇷 VF / FR sur noirflixhub`;
      const baseDesc = out.description ?? form.description;
      const fullDesc = baseDesc.includes("Langue d'origine") ? baseDesc : `${baseDesc}${footer}`;
      setForm((f) => ({
        ...f,
        description: fullDesc,
        release_year: out.release_year ? String(out.release_year) : f.release_year,
        duration_minutes: out.duration_minutes ? String(out.duration_minutes) : f.duration_minutes,
        original_language: lang || f.original_language,
      }));

      const cast: { actor_name: string; role_name: string | null }[] = Array.isArray(out.cast) ? out.cast : [];
      if (cast.length) {
        if (editId) {
          // Insertion immédiate
          const rows = cast.map((c, i) => ({
            movie_id: editId,
            actor_name: c.actor_name,
            role_name: c.role_name,
            position: i,
          }));
          const { error } = await supabase.from("movie_cast").insert(rows);
          if (error) toast.error(`Casting: ${error.message}`);
          else toast.success(`Casting ajouté (${rows.length} acteurs)`);
        } else {
          setPendingCast(cast);
          toast.success(`Casting prêt (${cast.length} acteurs) — sera ajouté à la création`);
        }
      }
      toast.success("Métadonnées générées" + (out.category_suggestion ? ` · genre: ${out.category_suggestion}` : ""));
    } catch (e: any) {
      toast.error(e?.message ?? "Erreur IA");
    } finally {
      setGenLoading(false);
    }
  };

  const autoModerate = async (c: any) => {
    setModLoadingId(c.id);
    try {
      const accessToken = await getToken();
      const out = await modFn({ data: { accessToken, content: c.content } });
      if (out.severity === "block") {
        await supabase.from("movie_comments").delete().eq("id", c.id);
        toast.success(`Supprimé (${out.reason})`);
        reload();
      } else {
        toast(out.severity === "warn" ? `⚠️ Limite: ${out.reason}` : `✅ OK: ${out.reason}`);
      }
    } catch (e: any) {
      toast.error(e?.message ?? "Erreur IA");
    } finally {
      setModLoadingId(null);
    }
  };

  const sendTg = async () => {
    if (!tgText.trim()) return;
    try {
      const accessToken = await getToken();
      const r: any = await tgFn({ data: { accessToken, text: tgText } });
      if (r.ok) { toast.success("Envoyé sur Telegram"); setTgText(""); }
      else toast.error(r.error ?? JSON.stringify(r.body));
    } catch (e: any) { toast.error(e?.message ?? "Erreur"); }
  };

  const reload = async () => {
    const [{ data: c }, { data: m }, { data: l }, { data: s }, { data: a }, statsRes, advRes, usersRes, { data: cm }, { data: dl }, { data: rq }, { data: nf }, ddosRes, suspectRes] = await Promise.all([
      supabase.from("categories").select("*").order("name"),
      supabase.from("movies").select("*, categories(name)").order("created_at", { ascending: false }),
      supabase.rpc("admin_logs_with_names", { _limit: 200 }),
      supabase.rpc("suspicious_login_emails"),
      supabase.from("login_attempts").select("*").order("created_at", { ascending: false }).limit(30),
      supabase.rpc("admin_dashboard_stats"),
      supabase.rpc("admin_advanced_stats"),
      supabase.rpc("admin_list_users"),
      supabase.from("movie_comments").select("*, profiles(display_name), movies(title)").order("created_at", { ascending: false }).limit(50),
      supabase.from("downloads").select("*").order("created_at", { ascending: false }),
      supabase.from("film_requests").select("*, profiles(display_name)").order("created_at", { ascending: false }).limit(100),
      supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.rpc("request_stats_last_hour"),
      supabase.rpc("ddos_suspect_ips", { _threshold: 200, _window_minutes: 5 }),
    ]);
    setCats(c ?? []); setMovies(m ?? []); setLogs(l ?? []);
    setSuspicious(s ?? []); setRecentAttempts(a ?? []);
    setStats(statsRes.data ?? null);
    setAdvStats(advRes.data ?? null);
    setUsers(usersRes.data ?? []);
    setComments(cm ?? []);
    setDownloads(dl ?? []); setRequests(rq ?? []); setNotifs(nf ?? []);
    setDdosStats(ddosRes.data ?? null);
    setDdosSuspects((suspectRes as any)?.data ?? []);
    setDdosUpdatedAt(new Date());
  };

  // Live refresh DDoS stats every 5s when enabled
  useEffect(() => {
    if (!isAdmin || !liveDdos) return;
    const tick = async () => {
      const [ddosRes, suspectRes] = await Promise.all([
        supabase.rpc("request_stats_last_hour"),
        supabase.rpc("ddos_suspect_ips", { _threshold: 200, _window_minutes: 5 }),
      ]);
      setDdosStats(ddosRes.data ?? null);
      setDdosSuspects((suspectRes as any)?.data ?? []);
      setDdosUpdatedAt(new Date());
    };
    const id = setInterval(tick, 5000);
    return () => clearInterval(id);
  }, [isAdmin, liveDdos]);

  useEffect(() => {
    if (loading) return;
    if (!user) { navigate({ to: "/auth" }); return; }
    if (!isAdmin) return;
    reload();
  }, [user, isAdmin, loading]);

  if (loading) return null;
  if (!isAdmin) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="pt-32 px-6 text-center">
          <Shield className="h-12 w-12 text-primary mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Accès admin requis</h1>
        </div>
      </div>
    );
  }

  const uploadFile = async (file: File, bucket: "videos" | "posters") => {
    const ext = file.name.split(".").pop();
    const path = `${crypto.randomUUID()}.${ext}`;
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("Non authentifié");

    if (bucket === "videos" && file.size > 40 * 1024 * 1024) return uploadLargeVideoInChunks(file);

    setProgress(0);
    setUploadMessage(`Upload de ${file.name}...`);
    const response = await fetch("/api/public/upload-video-chunk", {
      method: "POST",
      headers: {
        authorization: `Bearer ${session.access_token}`,
        "content-type": file.type || "application/octet-stream",
        "x-upload-bucket": bucket,
        "x-upload-path": path,
      },
      body: file,
    });
    if (!response.ok) throw new Error(await response.text());
    setProgress(100); setUploadMessage("Upload terminé");
    window.setTimeout(() => setProgress(0), 500);
    return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  };

  const uploadLargeVideoInChunks = async (file: File) => {
    const chunkSize = 5 * 1024 * 1024;
    const concurrentUploads = 4;
    const maxRetries = 3;
    const chunkTimeoutMs = 120000;
    const uploadId = crypto.randomUUID();
    const totalChunks = Math.ceil(file.size / chunkSize);
    const ext = file.name.split(".").pop() || "bin";
    const chunks: { path: string; size: number }[] = new Array(totalChunks);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("Non authentifié");

    const uploadChunk = async (chunkPath: string, body: Blob, contentType = "application/octet-stream", attempt = 1): Promise<void> => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), chunkTimeoutMs);
      try {
        const response = await fetch("/api/public/upload-video-chunk", {
          method: "POST",
          headers: {
            authorization: `Bearer ${session.access_token}`,
            "content-type": contentType,
            "x-upload-bucket": "videos",
            "x-upload-path": chunkPath,
          },
          body, signal: controller.signal,
        });
        if (!response.ok) throw new Error(await response.text());
      } catch (error: any) {
        if (attempt < maxRetries) {
          await new Promise((resolve) => window.setTimeout(resolve, 1000 * attempt * attempt));
          return uploadChunk(chunkPath, body, contentType, attempt + 1);
        }
        throw new Error(`Upload bloqué : ${error?.message || "erreur"}`);
      } finally { window.clearTimeout(timeout); }
    };

    setProgress(0);
    setUploadMessage(`Upload en ${totalChunks} morceaux...`);
    let completedChunks = 0; let nextChunkIndex = 0;
    const uploadWorker = async () => {
      while (nextChunkIndex < totalChunks) {
        const index = nextChunkIndex; nextChunkIndex += 1;
        const start = index * chunkSize;
        const end = Math.min(start + chunkSize, file.size);
        const chunk = file.slice(start, end);
        const chunkPath = `chunked/${uploadId}/part-${String(index).padStart(5, "0")}.${ext}.part`;
        await uploadChunk(chunkPath, chunk);
        chunks[index] = { path: chunkPath, size: chunk.size };
        completedChunks += 1;
        const percent = Math.min(99, Math.floor((completedChunks / totalChunks) * 100));
        setProgress(percent);
        setUploadMessage(`Upload... ${percent}% (${completedChunks}/${totalChunks})`);
      }
    };

    await Promise.all(Array.from({ length: Math.min(concurrentUploads, totalChunks) }, () => uploadWorker()));
    if (chunks.some((chunk) => !chunk)) throw new Error("Upload incomplet");

    const manifestPath = `chunked/${uploadId}/manifest.json`;
    const manifest = {
      version: 1, fileName: file.name, fileSize: file.size,
      contentType: file.type || (ext.toLowerCase() === "mkv" ? "video/x-matroska" : "video/mp4"),
      chunkSize, chunks,
    };
    await uploadChunk(manifestPath, new Blob([JSON.stringify(manifest)], { type: "application/json" }), "application/json");
    setProgress(100);
    setUploadMessage("Gros film uploadé");
    window.setTimeout(() => setProgress(0), 500);
    return `chunked://videos/${manifestPath}`;
  };

  const onFile = (bucket: "videos" | "posters", target: "video_url" | "poster_url" | "backdrop_url") =>
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]; if (!file) return;
      setUploading(true);
      try { const url = await uploadFile(file, bucket); setForm((f) => ({ ...f, [target]: url })); toast.success("Upload OK"); }
      catch (err: any) { toast.error(err.message); }
      finally { setUploading(false); }
    };

  const submitMovie = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: form.title,
      description: form.description || null,
      poster_url: form.poster_url || null,
      backdrop_url: form.backdrop_url || null,
      video_url: form.video_url,
      duration_minutes: form.duration_minutes ? parseInt(form.duration_minutes) : null,
      release_year: form.release_year ? parseInt(form.release_year) : null,
      category_id: form.category_id || null,
      featured: form.featured,
      original_title: form.original_title || null,
      original_language: form.original_language || null,
      quality: form.quality || null,
      file_size_gb: form.file_size_gb ? Number(form.file_size_gb) : null,
      trailer_youtube_id: form.trailer_youtube_id?.trim() || null,
    };
    if (editId) {
      const { error } = await supabase.from("movies").update(payload).eq("id", editId);
      if (error) return toast.error(error.message);
      await logAdminAction("update_movie", "movie", editId, { title: form.title });
      toast.success("Film modifié");
    } else {
      const { data: inserted, error } = await supabase.from("movies").insert(payload).select("id").maybeSingle();
      if (error) return toast.error(error.message);
      await logAdminAction("create_movie", "movie", null as any, { title: form.title });
      toast.success("Film ajouté");
      // Insertion du casting en attente (généré par l'IA)
      if (inserted?.id && pendingCast.length) {
        const rows = pendingCast.map((c, i) => ({
          movie_id: inserted.id,
          actor_name: c.actor_name,
          role_name: c.role_name,
          position: i,
        }));
        const { error: castErr } = await supabase.from("movie_cast").insert(rows);
        if (castErr) toast.error(`Casting: ${castErr.message}`);
        else toast.success(`🎭 Casting ajouté (${rows.length} acteurs)`);
        setPendingCast([]);
      }
      // Notif Telegram automatique
      try {
        const accessToken = await getToken();
        const catName = cats.find((c) => c.id === payload.category_id)?.name;
        const url = inserted?.id
          ? `https://noirflixhub.life/movie/${inserted.id}`
          : "https://noirflixhub.life";
        const lines = [
          `🎬 <b>NOUVEAU FILM SUR NOIRFLIX</b>`,
          ``,
          `<b>${form.title}</b>${form.release_year ? ` (${form.release_year})` : ""}`,
          catName ? `🏷️ ${catName}` : null,
          form.duration_minutes ? `⏱️ ${form.duration_minutes} min` : null,
          form.description ? `\n${form.description.slice(0, 400)}` : null,
          ``,
          `▶️ ${url}`,
        ].filter(Boolean).join("\n");
        const r: any = await tgFn({ data: { accessToken, text: lines } });
        if (r?.ok) toast.success("📣 Notif Telegram envoyée");
      } catch { /* silent */ }
    }
    if (!editId && keepContext) {
      // Garde catégorie / qualité / année / featured pour l'ajout suivant
      setForm((f) => ({
        ...emptyForm,
        category_id: f.category_id,
        quality: f.quality,
        release_year: f.release_year,
        featured: f.featured,
      }));
    } else {
      setForm({ ...emptyForm });
    }
    setEditId(null); setEditing(false); reload();
  };

  const startEdit = (m: any) => {
    setEditId(m.id);
    setForm({
      title: m.title ?? "",
      description: m.description ?? "",
      poster_url: m.poster_url ?? "",
      backdrop_url: m.backdrop_url ?? "",
      video_url: m.video_url ?? "",
      duration_minutes: m.duration_minutes ? String(m.duration_minutes) : "",
      release_year: m.release_year ? String(m.release_year) : "",
      category_id: m.category_id ?? "",
      featured: !!m.featured,
      original_title: m.original_title ?? "",
      original_language: m.original_language ?? "",
      quality: m.quality ?? "",
      file_size_gb: m.file_size_gb != null ? String(m.file_size_gb) : "",
      trailer_youtube_id: m.trailer_youtube_id ?? "",
    });
    setEditing(true);
  };

  const deleteMovie = async (id: string) => {
    if (!confirm("Supprimer ce film ?")) return;
    const movie = movies.find((m) => m.id === id);
    const { error } = await supabase.from("movies").delete().eq("id", id);
    if (error) return toast.error(error.message);
    await logAdminAction("delete_movie", "movie", id, { title: movie?.title });
    toast.success("Supprimé"); reload();
  };

  const grantAdmin = async () => {
    if (!makeAdminEmail) return;
    const { data: profile } = await supabase.from("profiles").select("id").ilike("display_name", makeAdminEmail).maybeSingle();
    if (!profile) return toast.error("Utilisateur introuvable");
    const { error } = await supabase.from("user_roles").insert({ user_id: profile.id, role: "admin" });
    if (error) return toast.error(error.message);
    await logAdminAction("grant_admin", "user", profile.id, { name: makeAdminEmail });
    toast.success("Admin attribué"); setMakeAdminEmail(""); reload();
  };

  const revokeAdmin = async (uid: string, name: string) => {
    if (!confirm(`Retirer admin à ${name} ?`)) return;
    const { error } = await supabase.from("user_roles").delete().eq("user_id", uid).eq("role", "admin");
    if (error) return toast.error(error.message);
    await logAdminAction("revoke_admin", "user", uid, { name }); reload();
  };

  const toggleBan = async (uid: string, name: string, isBanned: boolean) => {
    if (!confirm(isBanned ? `Débannir ${name} ?` : `Bannir ${name} ?`)) return;
    if (isBanned) {
      const { error } = await supabase.from("banned_users").delete().eq("user_id", uid);
      if (error) return toast.error(error.message);
      await logAdminAction("unban_user", "user", uid, { name });
    } else {
      const { error } = await supabase.from("banned_users").insert({ user_id: uid, banned_by: user!.id, reason: "Banni par admin" });
      if (error) return toast.error(error.message);
      await logAdminAction("ban_user", "user", uid, { name });
    }
    reload();
  };

  const forceLogout = async (uid: string, name: string) => {
    if (!confirm(`Forcer la déconnexion de ${name} ?`)) return;
    const { error } = await supabase.from("profiles").update({ force_logout_at: new Date().toISOString() }).eq("id", uid);
    if (error) return toast.error(error.message);
    await logAdminAction("force_logout", "user", uid, { name });
    toast.success(`${name} sera déconnecté dans 30 s max.`);
  };

  const exportCsv = (rows: any[], filename: string) => {
    if (!rows.length) return toast.error("Aucune donnée à exporter");
    const headers = Object.keys(rows[0]);
    const escape = (v: any) => {
      if (v === null || v === undefined) return "";
      const s = typeof v === "object" ? JSON.stringify(v) : String(v);
      return `"${s.replace(/"/g, '""')}"`;
    };
    const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => escape(r[h])).join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
    toast.success(`Export ${filename} (${rows.length} lignes)`);
  };

  const exportTable = async (table: "profiles" | "movies" | "login_attempts" | "admin_logs" | "downloads" | "film_requests") => {
    const { data, error } = await supabase.from(table).select("*").limit(5000);
    if (error) return toast.error(error.message);
    exportCsv(data ?? [], `${table}-${new Date().toISOString().slice(0,10)}.csv`);
  };

  const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const addCategory = async (overrideName?: string): Promise<string | null> => {
    const name = (overrideName ?? newCat.name).trim();
    if (!name) { toast.error("Donne un nom à la catégorie"); return null; }
    const slug = (overrideName ? slugify(overrideName) : (newCat.slug.trim() || slugify(name)));
    if (!slug) { toast.error("Slug invalide"); return null; }
    const { data, error } = await supabase.from("categories").insert({ name, slug }).select("id").maybeSingle();
    if (error) { toast.error(`Erreur catégorie : ${error.message}`); return null; }
    await logAdminAction("create_category", "category", null as any, { name, slug });
    toast.success(`Catégorie « ${name} » créée`);
    setNewCat({ name: "", slug: "" });
    await reload();
    return data?.id ?? null;
  };

  const quickAddCategory = async () => {
    const name = window.prompt("Nom de la nouvelle catégorie :")?.trim();
    if (!name) return;
    const id = await addCategory(name);
    if (id) setForm((f) => ({ ...f, category_id: id }));
  };

  const deleteCategory = async (id: string, name: string) => {
    if (!confirm(`Supprimer la catégorie "${name}" ? Les films associés perdront leur catégorie.`)) return;
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) return toast.error(error.message);
    await logAdminAction("delete_category", "category", id, { name }); reload();
  };

  const renameCategory = async (id: string) => {
    const name = renameCatValue.trim();
    if (!name) return toast.error("Nom vide");
    const slug = slugify(name);
    const { error } = await supabase.from("categories").update({ name, slug }).eq("id", id);
    if (error) return toast.error(error.message);
    await logAdminAction("rename_category", "category", id, { name });
    toast.success("Catégorie renommée");
    setRenameCatId(null); setRenameCatValue(""); reload();
  };

  // === Bulk movies ===
  const toggleMovieSel = (id: string) =>
    setSelectedMovies((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const selectAllVisibleMovies = (rows: any[]) =>
    setSelectedMovies(new Set(rows.map((r) => r.id)));
  const clearMovieSel = () => setSelectedMovies(new Set());

  const bulkApply = async () => {
    const ids = Array.from(selectedMovies);
    if (!ids.length) return toast.error("Aucun film sélectionné");
    const patch: any = {};
    if (bulkCat) patch.category_id = bulkCat;
    if (bulkQuality) patch.quality = bulkQuality;
    if (bulkFeatured !== "none") patch.featured = bulkFeatured === "on";
    if (Object.keys(patch).length === 0) return toast.error("Choisis au moins une modification");
    if (!confirm(`Appliquer à ${ids.length} film(s) ?`)) return;
    const { error } = await supabase.from("movies").update(patch).in("id", ids);
    if (error) return toast.error(error.message);
    await logAdminAction("bulk_update_movies", "movie", undefined, { count: ids.length, patch });
    toast.success(`${ids.length} film(s) mis à jour`);
    clearMovieSel(); setBulkCat(""); setBulkQuality(""); setBulkFeatured("none");
    reload();
  };
  const bulkDeleteMovies = async () => {
    const ids = Array.from(selectedMovies);
    if (!ids.length) return;
    if (!confirm(`Supprimer DÉFINITIVEMENT ${ids.length} film(s) ? Cette action est irréversible.`)) return;
    const { error } = await supabase.from("movies").delete().in("id", ids);
    if (error) return toast.error(error.message);
    await logAdminAction("bulk_delete_movies", "movie", undefined, { count: ids.length });
    toast.success(`${ids.length} film(s) supprimé(s)`);
    clearMovieSel(); reload();
  };

  const deleteComment = async (id: string) => {
    await supabase.from("movie_comments").delete().eq("id", id);
    setSelectedComments((s) => { const n = new Set(s); n.delete(id); return n; });
    reload();
  };

  const bulkDeleteComments = async () => {
    const ids = Array.from(selectedComments);
    if (!ids.length) return;
    if (!confirm(`Supprimer ${ids.length} commentaire(s) ?`)) return;
    await supabase.from("movie_comments").delete().in("id", ids);
    await logAdminAction("bulk_delete_comments", "comment", undefined, { count: ids.length });
    setSelectedComments(new Set());
    toast.success(`${ids.length} commentaire(s) supprimé(s)`);
    reload();
  };

  const toggleCommentSel = (id: string) => {
    setSelectedComments((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };

  // === Downloads handlers ===
  const onDlFile = (target: "image_url" | "file_url") => async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setDlUploading(true);
    try {
      const ext = file.name.split(".").pop() ?? "bin";
      const path = `${target === "image_url" ? "img" : "file"}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("downloads").upload(path, file, { upsert: false, contentType: file.type || undefined });
      if (error) throw error;
      const { data: { publicUrl } } = supabase.storage.from("downloads").getPublicUrl(path);
      setDlForm((f) => ({ ...f, [target]: publicUrl, ...(target === "file_url" && !f.size_mb ? { size_mb: (file.size / 1024 / 1024).toFixed(1) } : {}) }));
      toast.success("Upload OK");
    } catch (err: any) { toast.error(err?.message ?? "Erreur upload"); }
    finally { setDlUploading(false); }
  };

  const submitDl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dlForm.title || !dlForm.file_url) return toast.error("Titre + fichier requis");
    const payload = {
      title: dlForm.title,
      description: dlForm.description || null,
      image_url: dlForm.image_url || null,
      file_url: dlForm.file_url,
      platform: dlForm.platform,
      category: dlForm.category,
      version: dlForm.version || null,
      size_mb: dlForm.size_mb ? Number(dlForm.size_mb) : null,
    };
    if (dlEditId) {
      const { error } = await supabase.from("downloads").update(payload).eq("id", dlEditId);
      if (error) return toast.error(error.message);
      await logAdminAction("update_download", "download", dlEditId, { title: payload.title });
      toast.success("Téléchargement modifié");
    } else {
      const { error } = await supabase.from("downloads").insert(payload);
      if (error) return toast.error(error.message);
      await logAdminAction("create_download", "download", null as any, { title: payload.title });
      toast.success("Téléchargement ajouté");
    }
    setDlForm({ ...emptyDl }); setDlEditId(null); reload();
  };

  const startDlEdit = (d: any) => {
    setDlEditId(d.id);
    setDlForm({
      title: d.title ?? "", description: d.description ?? "",
      image_url: d.image_url ?? "", file_url: d.file_url ?? "",
      platform: d.platform ?? "pc", category: d.category ?? "jeu",
      version: d.version ?? "", size_mb: d.size_mb ? String(d.size_mb) : "",
    });
  };

  const deleteDl = async (id: string, title: string) => {
    if (!confirm(`Supprimer "${title}" ?`)) return;
    const { error } = await supabase.from("downloads").delete().eq("id", id);
    if (error) return toast.error(error.message);
    await logAdminAction("delete_download", "download", id, { title });
    toast.success("Supprimé"); reload();
  };

  const setRequestStatus = async (id: string, status: "approved" | "rejected" | "pending") => {
    const { error } = await supabase.from("film_requests").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    await logAdminAction("update_request", "request", id, { status });
    reload();
  };
  const deleteRequest = async (id: string) => {
    if (!confirm("Supprimer cette demande ?")) return;
    await supabase.from("film_requests").delete().eq("id", id);
    reload();
  };

  const postNotif = async () => {
    if (!notifForm.title.trim()) return toast.error("Titre requis");
    const { error } = await supabase.from("notifications").insert({ title: notifForm.title, body: notifForm.body || null });
    if (error) return toast.error(error.message);
    await logAdminAction("create_notification", "notification", null as any, { title: notifForm.title });
    toast.success("Notification publiée");
    setNotifForm({ title: "", body: "" }); reload();
  };
  const broadcastToAll = async () => {
    if (!notifForm.title.trim()) return toast.error("Titre requis");
    if (!confirm("Envoyer cette notification à TOUS les utilisateurs ?")) return;
    const { data, error } = await supabase.rpc("broadcast_notification", {
      _title: notifForm.title,
      _body: notifForm.body || "",
      _kind: "info",
    } as any);
    if (error) return toast.error(error.message);
    await logAdminAction("broadcast_notification", "notification", null as any, { title: notifForm.title, count: data });
    toast.success(`📢 Envoyé à ${data} utilisateur(s)`);
    setNotifForm({ title: "", body: "" });
  };
  const deleteNotif = async (id: string) => {
    await supabase.from("notifications").delete().eq("id", id);
    reload();
  };

  const filteredMovies = movies.filter((m) =>
    !movieSearch || m.title.toLowerCase().includes(movieSearch.toLowerCase()),
  );
  const filteredUsers = users.filter((u) =>
    !userSearch || (u.display_name ?? "").toLowerCase().includes(userSearch.toLowerCase()) ||
    (u.email ?? "").toLowerCase().includes(userSearch.toLowerCase()),
  );

  return (
    <div className="min-h-screen pb-20">
      <Navbar />
      <div className="pt-24 px-4 md:px-12 max-w-7xl mx-auto">
        <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
          <h1 className="text-display text-4xl md:text-5xl flex items-center gap-3">
            <Shield className="h-8 w-8 text-primary" /> Espace Admin
          </h1>
          <a
            href="https://f519f01e-fd56-4d29-adaa-1223b9afd617-00-2laeqv72u5nky.janeway.replit.dev/catalog"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 h-10 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition"
          >
            🎬 Catalogue Films (Replit)
          </a>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="flex-wrap h-auto gap-1 mb-6">
            <TabsTrigger value="dashboard"><BarChart3 className="h-4 w-4 mr-1" />Dashboard</TabsTrigger>
            <TabsTrigger value="analytics"><TrendingUp className="h-4 w-4 mr-1" />Analytics</TabsTrigger>
            <TabsTrigger value="movies"><Film className="h-4 w-4 mr-1" />Films</TabsTrigger>
            <TabsTrigger value="categories"><Tag className="h-4 w-4 mr-1" />Catégories</TabsTrigger>
            <TabsTrigger value="users"><Users className="h-4 w-4 mr-1" />Utilisateurs</TabsTrigger>
            <TabsTrigger value="comments"><MessageSquare className="h-4 w-4 mr-1" />Commentaires</TabsTrigger>
            <TabsTrigger value="security"><AlertTriangle className="h-4 w-4 mr-1" />Sécurité</TabsTrigger>
            <TabsTrigger value="downloads"><DLIcon className="h-4 w-4 mr-1" />Téléchargements</TabsTrigger>
            <TabsTrigger value="requests"><Inbox className="h-4 w-4 mr-1" />Demandes</TabsTrigger>
            <TabsTrigger value="notifs"><Bell className="h-4 w-4 mr-1" />Notifications</TabsTrigger>
            <TabsTrigger value="ai"><Bot className="h-4 w-4 mr-1" />Assistant IA</TabsTrigger>
            <TabsTrigger value="logs"><ScrollText className="h-4 w-4 mr-1" />Journal</TabsTrigger>
            <TabsTrigger value="live"><Sparkles className="h-4 w-4 mr-1" />Live & Export</TabsTrigger>
            <TabsTrigger value="iptv"><DLIcon className="h-4 w-4 mr-1" />Import IPTV</TabsTrigger>
            <TabsTrigger value="tmdb"><Sparkles className="h-4 w-4 mr-1" />Import TMDB</TabsTrigger>
          </TabsList>

          {/* DASHBOARD */}
          <TabsContent value="dashboard">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
              <StatCard icon={<Film className="h-5 w-5" />} label="Films" value={stats?.total_movies ?? 0} />
              <StatCard icon={<Users className="h-5 w-5" />} label="Utilisateurs" value={stats?.total_users ?? 0} />
              <StatCard icon={<Eye className="h-5 w-5" />} label="Vues totales" value={stats?.total_views ?? 0} />
              <StatCard icon={<Star className="h-5 w-5" />} label="Notes" value={stats?.total_ratings ?? 0} />
              <StatCard icon={<MessageSquare className="h-5 w-5" />} label="Commentaires" value={stats?.total_comments ?? 0} />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <Card className="p-5 gradient-card">
                <h3 className="text-display text-lg mb-3">Top 10 films (vues)</h3>
                <div className="space-y-2">
                  {(stats?.top_movies ?? []).map((m: any, i: number) => (
                    <Link key={m.id} to="/movie/$id" params={{ id: m.id }} className="flex items-center gap-3 p-2 rounded hover:bg-secondary/50">
                      <span className="text-primary font-bold w-6">#{i + 1}</span>
                      {m.poster_url && <img src={m.poster_url} className="h-10 w-7 object-cover rounded" alt="" />}
                      <span className="flex-1 text-sm truncate">{m.title}</span>
                      <span className="text-xs text-muted-foreground">{m.views_count} vues</span>
                    </Link>
                  ))}
                  {(!stats?.top_movies || stats.top_movies.length === 0) && <p className="text-sm text-muted-foreground">Aucune donnée.</p>}
                </div>
              </Card>

              <Card className="p-5 gradient-card">
                <h3 className="text-display text-lg mb-3">Inscriptions (30 derniers jours)</h3>
                <SignupChart data={stats?.signups_per_day ?? []} />
                <h3 className="text-display text-lg mt-6 mb-3">Derniers inscrits</h3>
                <div className="space-y-1">
                  {(stats?.recent_signups ?? []).map((u: any) => (
                    <div key={u.id} className="text-sm flex justify-between p-2 rounded bg-secondary/30">
                      <span>{u.display_name ?? "—"}</span>
                      <span className="text-xs text-muted-foreground">{new Date(u.created_at).toLocaleDateString("fr-FR")}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* ANALYTICS */}
          <TabsContent value="analytics">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              <StatCard icon={<Users className="h-5 w-5" />} label="Actifs 7j" value={advStats?.active_users_7d ?? 0} />
              <StatCard icon={<Users className="h-5 w-5" />} label="Actifs 30j" value={advStats?.active_users_30d ?? 0} />
              <StatCard icon={<Star className="h-5 w-5" />} label="Note moyenne" value={Number(advStats?.avg_rating ?? 0)} />
              <StatCard icon={<Ban className="h-5 w-5" />} label="Bannis" value={advStats?.banned_count ?? 0} />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <Card className="p-5 gradient-card">
                <h3 className="text-display text-lg mb-3">Vues quotidiennes (30j)</h3>
                <SignupChart data={(advStats?.views_per_day ?? []).map((d: any) => ({ day: d.day, n: d.n }))} />
              </Card>
              <Card className="p-5 gradient-card">
                <h3 className="text-display text-lg mb-3">Commentaires quotidiens (30j)</h3>
                <SignupChart data={(advStats?.comments_per_day ?? []).map((d: any) => ({ day: d.day, n: d.n }))} />
              </Card>

              <Card className="p-5 gradient-card">
                <h3 className="text-display text-lg mb-3">Top 10 utilisateurs (vues)</h3>
                <div className="space-y-1">
                  {(advStats?.top_users ?? []).map((u: any, i: number) => (
                    <div key={u.id} className="flex items-center gap-3 p-2 rounded bg-secondary/30">
                      <span className="text-primary font-bold w-6">#{i + 1}</span>
                      {u.avatar_url ? <img src={u.avatar_url} className="h-7 w-7 rounded-full object-cover" alt="" /> : <div className="h-7 w-7 rounded-full bg-primary/20" />}
                      <span className="flex-1 text-sm truncate">{u.display_name ?? "—"}</span>
                      <span className="text-xs text-muted-foreground">{u.watches} vues</span>
                    </div>
                  ))}
                  {(!advStats?.top_users || advStats.top_users.length === 0) && <p className="text-sm text-muted-foreground">Aucune donnée.</p>}
                </div>
              </Card>

              <Card className="p-5 gradient-card">
                <h3 className="text-display text-lg mb-3">Films par catégorie</h3>
                <div className="space-y-1">
                  {(advStats?.movies_per_category ?? []).map((c: any) => {
                    const max = Math.max(...(advStats?.movies_per_category ?? []).map((x: any) => x.n), 1);
                    return (
                      <div key={c.name} className="text-sm">
                        <div className="flex justify-between mb-1"><span>{c.name}</span><span className="text-muted-foreground">{c.n}</span></div>
                        <div className="h-2 bg-secondary rounded-full overflow-hidden"><div className="h-full bg-primary" style={{ width: `${(c.n / max) * 100}%` }} /></div>
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground mt-4">📦 Films sans aucune vue : <strong className="text-primary">{advStats?.unwatched_movies_count ?? 0}</strong></p>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="movies">
            <Card className="p-6 mb-6 gradient-card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl text-display">{editId ? "Modifier le film" : "Ajouter un film"}</h2>
                {editId && <Button variant="ghost" size="sm" onClick={() => { setEditId(null); setForm({ ...emptyForm }); }}>Annuler l'édition</Button>}
              </div>
              <form onSubmit={submitMovie} className="grid md:grid-cols-2 gap-4">
                <div><Label>Titre *</Label><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
                <div>
                  <Label>Catégorie</Label>
                  <div className="flex gap-2">
                    <Select value={form.category_id} onValueChange={(v) => setForm({ ...form, category_id: v })}>
                      <SelectTrigger><SelectValue placeholder={cats.length ? "Choisir..." : "Aucune catégorie — clique +"} /></SelectTrigger>
                      <SelectContent>{cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                    </Select>
                    <Button type="button" variant="outline" size="icon" onClick={quickAddCategory} title="Créer une nouvelle catégorie">+</Button>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <Label>Description</Label>
                    <Button type="button" size="sm" variant="ghost" onClick={generateDescription} disabled={genLoading}>
                      <Sparkles className="h-3 w-3 mr-1" />{genLoading ? "Génération..." : "Générer avec IA"}
                    </Button>
                  </div>
                  <Textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div>
                  <Label>Poster (2:3)</Label>
                  <Input value={form.poster_url} onChange={(e) => setForm({ ...form, poster_url: e.target.value })} placeholder="URL ou upload" />
                  <Input type="file" accept="image/*" onChange={onFile("posters", "poster_url")} disabled={uploading} className="mt-2" />
                </div>
                <div>
                  <Label>Image Backdrop (16:9)</Label>
                  <Input value={form.backdrop_url} onChange={(e) => setForm({ ...form, backdrop_url: e.target.value })} placeholder="URL ou upload" />
                  <Input type="file" accept="image/*" onChange={onFile("posters", "backdrop_url")} disabled={uploading} className="mt-2" />
                </div>
                <div className="md:col-span-2">
                  <Label>Vidéo (mp4) *</Label>
                  <Input required value={form.video_url} onChange={(e) => setForm({ ...form, video_url: e.target.value })} placeholder="URL ou upload" />
                  <Input type="file" accept="video/*,.mkv" onChange={onFile("videos", "video_url")} disabled={uploading} className="mt-2" />
                  {uploadMessage && (
                    <div className="mt-2">
                      <p className="text-xs text-muted-foreground">{uploadMessage}</p>
                      {progress > 0 && <div className="h-1 bg-secondary rounded-full mt-1 overflow-hidden"><div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} /></div>}
                    </div>
                  )}
                </div>
                <div><Label>Durée (min)</Label><Input type="number" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })} /></div>
                <div><Label>Année</Label><Input type="number" value={form.release_year} onChange={(e) => setForm({ ...form, release_year: e.target.value })} /></div>
                <div><Label>Titre original</Label><Input value={form.original_title} onChange={(e) => setForm({ ...form, original_title: e.target.value })} placeholder="Ex: Taxi 2" /></div>
                <div><Label>Langue d'origine</Label><Input value={form.original_language} onChange={(e) => setForm({ ...form, original_language: e.target.value })} placeholder="Ex: FR, EN, JP…" /></div>
                <div><Label>Qualité</Label>
                  <Select value={form.quality || "__none"} onValueChange={(v) => setForm({ ...form, quality: v === "__none" ? "" : v })}>
                    <SelectTrigger><SelectValue placeholder="Qualité" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none">— non précisée —</SelectItem>
                      <SelectItem value="4K">4K</SelectItem>
                      <SelectItem value="1080p">1080p</SelectItem>
                      <SelectItem value="720p">720p</SelectItem>
                      <SelectItem value="480p">480p</SelectItem>
                      <SelectItem value="HD">HD</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Poids (Go)</Label><Input type="number" step="0.01" value={form.file_size_gb} onChange={(e) => setForm({ ...form, file_size_gb: e.target.value })} placeholder="Ex: 8.40" /></div>
                <div className="md:col-span-2"><Label>🎬 Bande-annonce YouTube (ID)</Label><Input value={form.trailer_youtube_id} onChange={(e) => setForm({ ...form, trailer_youtube_id: e.target.value })} placeholder="Ex: dQw4w9WgXcQ (juste l'ID, pas l'URL)" /></div>
                <label className="flex items-center gap-2 md:col-span-2"><input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> En vedette (Hero)</label>
                {!editId && (
                  <label className="flex items-center gap-2 md:col-span-2 text-sm bg-primary/10 border border-primary/30 rounded-lg px-3 py-2">
                    <input type="checkbox" checked={keepContext} onChange={(e) => setKeepContext(e.target.checked)} />
                    🔁 Mode ajout en série — garde catégorie / qualité / année après l'ajout (pour ajouter plusieurs films à la suite)
                  </label>
                )}
                <Button type="submit" className="md:col-span-2 shadow-red">{editId ? "Enregistrer" : (keepContext ? "Ajouter et continuer ➕" : "Ajouter le film")}</Button>
              </form>

              {editId && (
                <div className="mt-6 pt-6 border-t border-border">
                  <h3 className="text-lg text-display mb-3 flex items-center gap-2"><Users className="h-4 w-4 text-primary" /> Distribution principale</h3>
                  <CastManager movieId={editId} />
                </div>
              )}
            </Card>

            <Card className="p-6 gradient-card">
              <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
                <h2 className="text-2xl text-display">Catalogue ({movies.length})</h2>
                <Input placeholder="Rechercher..." value={movieSearch} onChange={(e) => setMovieSearch(e.target.value)} className="max-w-xs" />
              </div>

              {/* Bulk action bar */}
              <div className="mb-3 p-3 rounded-md bg-primary/5 border border-primary/20">
                <div className="flex items-center gap-2 mb-2 flex-wrap text-sm">
                  <Button size="sm" variant="ghost" onClick={() => selectAllVisibleMovies(filteredMovies)}><CheckSquare className="h-4 w-4 mr-1" />Tout</Button>
                  <Button size="sm" variant="ghost" onClick={clearMovieSel}><Square className="h-4 w-4 mr-1" />Aucun</Button>
                  <span className="text-muted-foreground">{selectedMovies.size} sélectionné(s)</span>
                </div>
                {selectedMovies.size > 0 && (
                  <div className="grid md:grid-cols-4 gap-2">
                    <Select value={bulkCat || "__none"} onValueChange={(v) => setBulkCat(v === "__none" ? "" : v)}>
                      <SelectTrigger><SelectValue placeholder="Changer catégorie" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none">— ne pas changer —</SelectItem>
                        {cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Select value={bulkQuality || "__none"} onValueChange={(v) => setBulkQuality(v === "__none" ? "" : v)}>
                      <SelectTrigger><SelectValue placeholder="Changer qualité" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none">— ne pas changer —</SelectItem>
                        <SelectItem value="4K">4K</SelectItem>
                        <SelectItem value="1080p">1080p</SelectItem>
                        <SelectItem value="720p">720p</SelectItem>
                        <SelectItem value="480p">480p</SelectItem>
                        <SelectItem value="HD">HD</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={bulkFeatured} onValueChange={(v: any) => setBulkFeatured(v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Vedette : ne pas changer</SelectItem>
                        <SelectItem value="on">⭐ Mettre en vedette</SelectItem>
                        <SelectItem value="off">Retirer de vedette</SelectItem>
                      </SelectContent>
                    </Select>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={bulkApply} className="flex-1"><Save className="h-4 w-4 mr-1" />Appliquer</Button>
                      <Button size="sm" variant="destructive" onClick={bulkDeleteMovies}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2 max-h-[600px] overflow-y-auto">
                {filteredMovies.map((m) => (
                  <div key={m.id} className={`flex items-center gap-3 p-3 rounded-md ${selectedMovies.has(m.id) ? "bg-primary/10 border border-primary/40" : "bg-secondary/50"}`}>
                    <input type="checkbox" className="accent-primary" checked={selectedMovies.has(m.id)} onChange={() => toggleMovieSel(m.id)} />
                    {m.poster_url && <img src={m.poster_url} className="h-14 w-10 object-cover rounded" alt="" />}
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold truncate">{m.title} {m.featured && <span className="text-xs">⭐</span>}</div>
                      <div className="text-xs text-muted-foreground">{m.categories?.name ?? "—"} · {m.release_year ?? "—"} · {m.quality ?? "—"} · {m.views_count ?? 0} vues</div>
                    </div>
                    <Button size="icon" variant="ghost" onClick={() => startEdit(m)}><Pencil className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" onClick={() => deleteMovie(m.id)}><Trash2 className="h-4 w-4 text-primary" /></Button>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* CATEGORIES */}
          <TabsContent value="categories">
            <Card className="p-6 mb-6 gradient-card">
              <h2 className="text-2xl text-display mb-4">Nouvelle catégorie</h2>
              <div className="grid md:grid-cols-3 gap-3">
                <Input placeholder="Nom (ex: Horreur)" value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-") })} />
                <Input placeholder="Slug (ex: horreur)" value={newCat.slug} onChange={(e) => setNewCat({ ...newCat, slug: e.target.value })} />
                <Button onClick={() => addCategory()}>Créer</Button>
              </div>
            </Card>
            <Card className="p-6 gradient-card">
              <h2 className="text-2xl text-display mb-4">Catégories ({cats.length})</h2>
              <div className="space-y-2">
                {cats.map((c) => {
                  const count = movies.filter((m) => m.category_id === c.id).length;
                  return (
                    <div key={c.id} className="flex items-center gap-3 p-3 bg-secondary/50 rounded-md">
                      <Tag className="h-4 w-4 text-primary" />
                      <div className="flex-1">
                        {renameCatId === c.id ? (
                          <div className="flex gap-2">
                            <Input value={renameCatValue} onChange={(e) => setRenameCatValue(e.target.value)} className="h-8" autoFocus />
                            <Button size="sm" onClick={() => renameCategory(c.id)}><Save className="h-4 w-4" /></Button>
                            <Button size="sm" variant="ghost" onClick={() => { setRenameCatId(null); setRenameCatValue(""); }}><X className="h-4 w-4" /></Button>
                          </div>
                        ) : (
                          <>
                            <div className="font-semibold">{c.name}</div>
                            <div className="text-xs text-muted-foreground">/{c.slug} · {count} film{count > 1 ? "s" : ""}</div>
                          </>
                        )}
                      </div>
                      {renameCatId !== c.id && (
                        <Button size="icon" variant="ghost" onClick={() => { setRenameCatId(c.id); setRenameCatValue(c.name); }}><Pencil className="h-4 w-4" /></Button>
                      )}
                      <Button size="icon" variant="ghost" onClick={() => deleteCategory(c.id, c.name)}><Trash2 className="h-4 w-4 text-primary" /></Button>
                    </div>
                  );
                })}
              </div>
            </Card>
          </TabsContent>

          {/* USERS */}
          <TabsContent value="users">
            <Card className="p-6 mb-6 gradient-card">
              <h2 className="text-2xl text-display mb-4">Promouvoir un utilisateur en admin</h2>
              <div className="flex gap-2">
                <Input placeholder="display_name de l'utilisateur" value={makeAdminEmail} onChange={(e) => setMakeAdminEmail(e.target.value)} />
                <Button onClick={grantAdmin}>Attribuer admin</Button>
              </div>
            </Card>
            <Card className="p-6 gradient-card">
              <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
                <h2 className="text-2xl text-display">Utilisateurs ({users.length})</h2>
                <Input placeholder="Rechercher..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} className="max-w-xs" />
              </div>
              <div className="space-y-2 max-h-[600px] overflow-y-auto">
                {filteredUsers.map((u) => (
                  <div key={u.id} className="flex items-center gap-3 p-3 bg-secondary/50 rounded-md flex-wrap">
                    {u.avatar_url ? (
                      <img src={u.avatar_url} className="h-10 w-10 rounded-full object-cover" alt="" />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center">{(u.display_name ?? "?")[0]?.toUpperCase()}</div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold flex items-center gap-2">
                        {u.display_name ?? "—"}
                        {u.is_admin && <span className="text-xs px-2 py-0.5 rounded bg-primary/20 text-primary">Admin</span>}
                        {u.is_banned && <span className="text-xs px-2 py-0.5 rounded bg-destructive/20 text-destructive">Banni</span>}
                      </div>
                      <div className="text-xs text-muted-foreground truncate">{u.email} · {u.watch_count} films vus · inscrit le {new Date(u.created_at).toLocaleDateString("fr-FR")}</div>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => forceLogout(u.id, u.display_name ?? "?")} title="Forcer la déconnexion">
                      <ShieldOff className="h-4 w-4 mr-1" />Kick
                    </Button>
                    {u.is_admin ? (
                      <Button size="sm" variant="ghost" onClick={() => revokeAdmin(u.id, u.display_name)}><ShieldOff className="h-4 w-4 mr-1" />Retirer admin</Button>
                    ) : (
                      <Button size="sm" variant="ghost" onClick={() => toggleBan(u.id, u.display_name, u.is_banned)}>
                        <Ban className="h-4 w-4 mr-1" />{u.is_banned ? "Débannir" : "Bannir"}
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* COMMENTS */}
          <TabsContent value="comments">
            <Card className="p-6 gradient-card">
              <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
                <h2 className="text-2xl text-display">Derniers commentaires ({comments.length})</h2>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={() => setSelectedComments(new Set(comments.map((c) => c.id)))}>Tout sélectionner</Button>
                  <Button size="sm" variant="ghost" onClick={() => setSelectedComments(new Set())}>Effacer</Button>
                  <Button size="sm" variant="destructive" onClick={bulkDeleteComments} disabled={selectedComments.size === 0}>
                    <Trash2 className="h-4 w-4 mr-1" />Supprimer ({selectedComments.size})
                  </Button>
                </div>
              </div>
              <div className="space-y-2 max-h-[700px] overflow-y-auto">
                {comments.map((c) => (
                  <div key={c.id} className={`p-3 rounded-md flex gap-3 ${selectedComments.has(c.id) ? "bg-primary/10 border border-primary/40" : "bg-secondary/50"}`}>
                    <input type="checkbox" className="mt-1 accent-primary" checked={selectedComments.has(c.id)} onChange={() => toggleCommentSel(c.id)} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <div>
                          <span className="text-sm font-semibold">{c.profiles?.display_name ?? "?"}</span>
                          <span className="text-xs text-muted-foreground"> sur </span>
                          <Link to="/movie/$id" params={{ id: c.movie_id }} className="text-xs text-primary hover:underline">{c.movies?.title}</Link>
                        </div>
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost" onClick={() => autoModerate(c)} disabled={modLoadingId === c.id} title="Auto-modérer (IA)">
                            <Wand2 className={`h-4 w-4 ${modLoadingId === c.id ? "animate-pulse" : "text-primary"}`} />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => deleteComment(c.id)}><Trash2 className="h-4 w-4 text-primary" /></Button>
                        </div>
                      </div>
                      <p className="text-sm text-foreground/80 whitespace-pre-wrap">{c.content}</p>
                      <p className="text-xs text-muted-foreground mt-1">{new Date(c.created_at).toLocaleString("fr-FR")}</p>
                    </div>
                  </div>
                ))}
                {comments.length === 0 && <p className="text-sm text-muted-foreground">Aucun commentaire.</p>}
              </div>
            </Card>
          </TabsContent>

          {/* SECURITY */}
          <TabsContent value="security">
            {/* DDoS / Traffic */}
            <Card className="p-6 gradient-card border-primary/30 mb-6">
              <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                <h2 className="text-2xl text-display flex items-center gap-2">
                  <Flame className="h-6 w-6 text-primary" /> Trafic & Détection DDoS
                </h2>
                <div className="flex items-center gap-2 text-xs">
                  <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full border ${liveDdos ? "border-green-500/50 bg-green-500/10 text-green-400" : "border-white/20 bg-white/5 text-white/60"}`}>
                    <span className={`h-2 w-2 rounded-full ${liveDdos ? "bg-green-400 animate-pulse" : "bg-white/40"}`} />
                    {liveDdos ? "LIVE · 5s" : "Pause"}
                  </span>
                  {ddosUpdatedAt && (
                    <span className="text-white/40">MAJ {ddosUpdatedAt.toLocaleTimeString("fr-FR")}</span>
                  )}
                  <button
                    onClick={() => setLiveDdos((v) => !v)}
                    className="pill-border px-3 py-1 hover:bg-white/10 transition-colors"
                  >
                    {liveDdos ? "Pause" : "Reprendre"}
                  </button>
                </div>
              </div>

              {ddosStats && ddosStats.suspect_count > 0 && (
                <div className="mb-4 p-3 bg-destructive/10 border border-destructive/40 rounded text-sm text-destructive font-semibold flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" />
                  {ddosStats.suspect_count} IP(s) suspecte(s) détectée(s) — potentiel DDoS / brute-force HTTP
                </div>
              )}

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                <StatCard icon={<Activity className="h-5 w-5" />} label="Requêtes / h" value={ddosStats?.total_requests ?? 0} />
                <StatCard icon={<Globe className="h-5 w-5" />} label="IPs uniques / h" value={ddosStats?.unique_ips ?? 0} />
                <StatCard icon={<Flame className="h-5 w-5" />} label="Suspectes" value={ddosStats?.suspect_count ?? 0} />
                <StatCard icon={<Shield className="h-5 w-5" />} label="Codes 200" value={ddosStats?.status_codes?.find((s: any) => s.response_status === 200)?.n ?? 0} />
              </div>

              <div className="grid md:grid-cols-2 gap-4 mb-4">
                <div>
                  <h3 className="text-sm font-semibold mb-2 text-muted-foreground">Requêtes par minute (dernière heure)</h3>
                  <SignupChart data={(ddosStats?.requests_per_minute ?? []).map((d: any) => ({ day: new Date(d.minute).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }), n: d.n }))} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold mb-2 text-muted-foreground">Codes HTTP</h3>
                  <div className="space-y-1">
                    {(ddosStats?.status_codes ?? []).map((s: any) => (
                      <div key={s.response_status} className="flex justify-between text-sm">
                        <span className="font-mono">{s.response_status ?? "—"}</span>
                        <span>{s.n}</span>
                      </div>
                    ))}
                    {(!ddosStats?.status_codes || ddosStats.status_codes.length === 0) && <p className="text-sm text-muted-foreground">Aucune donnée.</p>}
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-semibold mb-2 text-muted-foreground">Top 20 IPs (dernière heure)</h3>
                  <div className="space-y-1 max-h-60 overflow-y-auto">
                    {(ddosStats?.top_ips ?? []).map((ip: any) => (
                      <div key={ip.ip_address} className="flex justify-between text-sm p-2 bg-secondary/30 rounded">
                        <span className="font-mono">{ip.ip_address ?? "Inconnue"}</span>
                        <span className="text-primary font-bold">{ip.n}</span>
                      </div>
                    ))}
                    {(!ddosStats?.top_ips || ddosStats.top_ips.length === 0) && <p className="text-sm text-muted-foreground">Aucune donnée.</p>}
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-semibold mb-2 text-muted-foreground">Top 20 chemins (dernière heure)</h3>
                  <div className="space-y-1 max-h-60 overflow-y-auto">
                    {(ddosStats?.top_paths ?? []).map((p: any) => (
                      <div key={p.path} className="flex justify-between text-sm p-2 bg-secondary/30 rounded">
                        <span className="truncate max-w-[200px] font-mono text-xs">{p.path}</span>
                        <span className="text-primary font-bold">{p.n}</span>
                      </div>
                    ))}
                    {(!ddosStats?.top_paths || ddosStats.top_paths.length === 0) && <p className="text-sm text-muted-foreground">Aucune donnée.</p>}
                  </div>
                </div>
              </div>

              {ddosSuspects.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-sm font-semibold mb-2 text-destructive flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" /> IPs suspectes (DDoS)
                  </h3>
                  <div className="space-y-1">
                    {ddosSuspects.map((sus) => (
                      <div key={sus.ip_address} className="flex justify-between text-sm p-2 bg-destructive/10 border border-destructive/30 rounded">
                        <span className="font-mono">{sus.ip_address}</span>
                        <span className="font-bold">{sus.request_count} req / {Math.max(1, Math.round((new Date(sus.last_seen).getTime() - new Date(sus.first_seen).getTime()) / 1000 / 60))} min</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>

            {/* Login attempts */}
            <Card className="p-6 gradient-card border-primary/30">
              <h2 className="text-2xl text-display mb-4 flex items-center gap-2">
                <AlertTriangle className="h-6 w-6 text-primary" /> Tentatives de connexion suspectes
              </h2>
              {suspicious.length === 0 ? (
                <p className="text-sm text-muted-foreground mb-4">Aucune activité suspecte (5+ échecs/heure).</p>
              ) : (
                <div className="space-y-1 mb-4">
                  {suspicious.map((s) => (
                    <div key={s.email} className="text-sm p-2 bg-primary/10 border border-primary/30 rounded flex justify-between">
                      <span className="font-mono">{s.email}</span>
                      <span className="text-primary font-bold">{s.fails} échecs · {new Date(s.last_try).toLocaleTimeString("fr-FR")}</span>
                    </div>
                  ))}
                </div>
              )}
              <h3 className="text-sm font-semibold mb-2 text-muted-foreground">30 dernières tentatives</h3>
              <div className="space-y-1 max-h-72 overflow-y-auto">
                {recentAttempts.map((a) => (
                  <div key={a.id} className="text-xs p-2 bg-secondary/30 rounded flex justify-between gap-2">
                    <span className="truncate">
                      <span className={a.success ? "text-green-500" : "text-primary"}>{a.success ? "✓" : "✗"}</span>{" "}
                      <span className="font-mono">{a.email}</span>
                      {a.ip_address && <span className="text-muted-foreground"> · {a.ip_address}</span>}
                    </span>
                    <span className="text-muted-foreground shrink-0">{new Date(a.created_at).toLocaleString("fr-FR")}</span>
                  </div>
                ))}
              </div>
            </Card>

            {/* STRESS TEST */}
            <Card className="p-6 gradient-card border-primary/30">
              <h2 className="text-2xl text-display mb-2 flex items-center gap-2">
                <Flame className="h-6 w-6 text-primary" /> Test de charge / Capacité
              </h2>
              <p className="text-xs text-muted-foreground mb-4">
                Simule du trafic intense sur ton propre site pour estimer à partir de combien de requêtes il tombe. Autorisé uniquement sur tes domaines.
              </p>
              <div className="grid sm:grid-cols-3 gap-3 mb-4">
                <div>
                  <Label className="text-xs">Connexions simultanées</Label>
                  <Input type="number" min={1} max={500} value={stressCfg.concurrency}
                    onChange={(e) => setStressCfg({ ...stressCfg, concurrency: Math.min(500, Math.max(1, parseInt(e.target.value || "1"))) })} />
                </div>
                <div>
                  <Label className="text-xs">Durée (sec)</Label>
                  <Input type="number" min={2} max={60} value={stressCfg.durationSec}
                    onChange={(e) => setStressCfg({ ...stressCfg, durationSec: Math.min(60, Math.max(2, parseInt(e.target.value || "2"))) })} />
                </div>
                <div className="flex items-end">
                  <Button
                    disabled={stressBusy}
                    className="w-full"
                    onClick={async () => {
                      setStressBusy(true); setStressRes(null);
                      try {
                        const url = window.location.origin + "/";
                        const r = await runStress({ data: { url, concurrency: stressCfg.concurrency, durationSec: stressCfg.durationSec } });
                        setStressRes(r);
                        toast.success("Test terminé");
                      } catch (e: any) {
                        toast.error(e?.message ?? "Erreur");
                      } finally { setStressBusy(false); }
                    }}>
                    <Flame className="h-4 w-4 mr-1" />
                    {stressBusy ? "Test en cours…" : "Lancer le test"}
                  </Button>
                </div>
              </div>

              {stressRes && (
                <div className="space-y-4">
                  <div className={`p-4 rounded-lg border ${
                    stressRes.health === "sain" ? "bg-green-500/10 border-green-500/40" :
                    stressRes.health === "lent" ? "bg-yellow-500/10 border-yellow-500/40" :
                    stressRes.health === "dégradé" ? "bg-orange-500/10 border-orange-500/40" :
                    "bg-destructive/10 border-destructive/40"
                  }`}>
                    <div className="text-xs uppercase tracking-wider opacity-70">État du site sous charge</div>
                    <div className="text-2xl font-bold capitalize">{stressRes.health}</div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <StatCard icon={<Activity className="h-5 w-5" />} label="Req/sec" value={stressRes.rps} />
                    <StatCard icon={<Activity className="h-5 w-5" />} label="Total" value={stressRes.total} />
                    <StatCard icon={<Shield className="h-5 w-5" />} label="OK" value={stressRes.ok} />
                    <StatCard icon={<AlertTriangle className="h-5 w-5" />} label="Erreurs" value={`${stressRes.errors} (${stressRes.errorRate}%)`} />
                    <StatCard icon={<Activity className="h-5 w-5" />} label="Latence moy" value={`${stressRes.avgMs} ms`} />
                    <StatCard icon={<Activity className="h-5 w-5" />} label="P95" value={`${stressRes.p95} ms`} />
                    <StatCard icon={<Activity className="h-5 w-5" />} label="P99" value={`${stressRes.p99} ms`} />
                    <StatCard icon={<Activity className="h-5 w-5" />} label="Max" value={`${stressRes.max} ms`} />
                  </div>
                  <div className="p-4 rounded-lg bg-secondary/30 border border-primary/20">
                    <div className="text-sm font-semibold mb-1">🎯 Estimation point de rupture</div>
                    <p className="text-xs text-muted-foreground mb-2">
                      Basée sur la latence moyenne observée à {stressCfg.concurrency} connexions parallèles.
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-xs text-muted-foreground">Capacité estimée</div>
                        <div className="text-xl font-bold text-primary">~{stressRes.maxConcurrentEstimate} connexions/s</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Pour KO le site (~)</div>
                        <div className="text-xl font-bold text-destructive">~{stressRes.reqToKO} req/s</div>
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold mb-1 text-muted-foreground">Codes HTTP</div>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(stressRes.statusCodes).map(([code, n]: any) => (
                        <span key={code} className={`px-2 py-1 rounded text-xs font-mono ${
                          code.startsWith("2") ? "bg-green-500/20 text-green-400" :
                          code.startsWith("4") ? "bg-yellow-500/20 text-yellow-400" :
                          "bg-destructive/20 text-destructive"
                        }`}>{code}: {n}</span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </Card>

            {/* AUDIT SÉCURITÉ */}
            <Card className="p-6 gradient-card border-primary/30">
              <h2 className="text-2xl text-display mb-2 flex items-center gap-2">
                <ShieldCheck className="h-6 w-6 text-primary" /> Audit de sécurité
              </h2>
              <p className="text-xs text-muted-foreground mb-4">
                Vérifie HTTPS, headers de sécurité, exposition de routes sensibles, comptes admin et tentatives suspectes.
              </p>
              <Button
                disabled={auditBusy}
                className="mb-4"
                onClick={async () => {
                  setAuditBusy(true); setAuditRes(null);
                  try {
                    const r = await runAudit({ data: { url: window.location.origin } });
                    setAuditRes(r);
                  } catch (e: any) { toast.error(e?.message ?? "Erreur"); }
                  finally { setAuditBusy(false); }
                }}>
                <ShieldCheck className="h-4 w-4 mr-1" />
                {auditBusy ? "Audit en cours…" : "Lancer l'audit"}
              </Button>

              {auditRes && (
                <div className="space-y-3">
                  <div className={`p-4 rounded-lg border text-center ${
                    auditRes.score >= 80 ? "bg-green-500/10 border-green-500/40" :
                    auditRes.score >= 50 ? "bg-yellow-500/10 border-yellow-500/40" :
                    "bg-destructive/10 border-destructive/40"
                  }`}>
                    <div className="text-xs uppercase tracking-wider opacity-70">Score sécurité</div>
                    <div className="text-4xl font-bold">{auditRes.score}/100</div>
                    <div className="text-xs opacity-70">{auditRes.checks.filter((c: any) => c.status === "ok").length} / {auditRes.total} checks OK</div>
                  </div>
                  <div className="space-y-1">
                    {auditRes.checks.map((c: any, i: number) => (
                      <div key={i} className={`p-3 rounded border flex items-start gap-3 ${
                        c.status === "ok" ? "bg-green-500/5 border-green-500/30" :
                        c.status === "warn" ? "bg-yellow-500/5 border-yellow-500/30" :
                        "bg-destructive/5 border-destructive/30"
                      }`}>
                        <div className="shrink-0">
                          {c.status === "ok" ? <Check className="h-4 w-4 text-green-500" /> :
                           c.status === "warn" ? <AlertTriangle className="h-4 w-4 text-yellow-500" /> :
                           <X className="h-4 w-4 text-destructive" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold">{c.name}</div>
                          <div className="text-xs text-muted-foreground font-mono truncate">{c.detail}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          </TabsContent>

          {/* AI ASSISTANT */}
          <TabsContent value="ai">
            <div className="grid lg:grid-cols-3 gap-4">
              <Card className="p-5 gradient-card lg:col-span-2 flex flex-col h-[600px]">
                <h2 className="text-2xl text-display mb-3 flex items-center gap-2">
                  <Bot className="h-6 w-6 text-primary" /> Chat avec ton bot admin
                </h2>
                <div className="flex-1 overflow-y-auto space-y-3 mb-3 pr-2">
                  {chatMessages.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      Demande-moi : "quels films marchent le mieux ?", "suggère 5 films d'horreur à ajouter", "résume l'activité de la semaine"...
                    </p>
                  )}
                  {chatMessages.map((m, i) => (
                    <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
                      <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>
                        {m.content}
                      </div>
                    </div>
                  ))}
                  {chatLoading && <div className="text-sm text-muted-foreground animate-pulse">Réflexion...</div>}
                </div>
                <div className="flex gap-2">
                  <Input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChat(); } }}
                    placeholder="Pose ta question..."
                    disabled={chatLoading}
                  />
                  <Button onClick={sendChat} disabled={chatLoading || !chatInput.trim()}>
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </Card>

              <Card className="p-5 gradient-card">
                <h2 className="text-2xl text-display mb-3">Notif Telegram</h2>
                <p className="text-xs text-muted-foreground mb-3">
                  Envoie un message manuel à ton canal Telegram. Nécessite le connecteur Telegram + secret <code>TELEGRAM_CHAT_ID</code>.
                </p>
                <Textarea rows={4} value={tgText} onChange={(e) => setTgText(e.target.value)} placeholder="Message..." className="mb-2" />
                <Button onClick={sendTg} disabled={!tgText.trim()} className="w-full">
                  <Send className="h-4 w-4 mr-2" /> Envoyer
                </Button>

                <div className="mt-6 text-xs text-muted-foreground space-y-1">
                  <p className="font-semibold text-foreground">Outils IA actifs :</p>
                  <p>• Chat assistant (cet onglet)</p>
                  <p>• Génération auto de description (onglet Films)</p>
                  <p>• Auto-modération commentaires (onglet Commentaires)</p>
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* DOWNLOADS */}
          <TabsContent value="downloads">
            <Card className="p-6 mb-6 gradient-card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl text-display">{dlEditId ? "Modifier le téléchargement" : "Ajouter un jeu / appli / logiciel"}</h2>
                {dlEditId && <Button variant="ghost" size="sm" onClick={() => { setDlEditId(null); setDlForm({ ...emptyDl }); }}>Annuler</Button>}
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Astuce : choisis une plateforme (PC/iOS/Android…) et une catégorie (Jeu, Outil, Musique…), puis téléverse le fichier ou colle un lien direct.
              </p>
              <form onSubmit={submitDl} className="grid md:grid-cols-2 gap-4">
                <div><Label>Titre *</Label><Input required value={dlForm.title} onChange={(e) => setDlForm({ ...dlForm, title: e.target.value })} /></div>
                <div><Label>Version</Label><Input value={dlForm.version} onChange={(e) => setDlForm({ ...dlForm, version: e.target.value })} placeholder="ex: 1.4.2" /></div>
                <div>
                  <Label>Plateforme</Label>
                  <Select value={dlForm.platform} onValueChange={(v) => setDlForm({ ...dlForm, platform: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pc">💻 PC</SelectItem>
                      <SelectItem value="mac">🖥️ Mac</SelectItem>
                      <SelectItem value="ios">🍎 iOS</SelectItem>
                      <SelectItem value="android">🤖 Android</SelectItem>
                      <SelectItem value="web">🌐 Web</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Catégorie</Label>
                  <Select value={dlForm.category} onValueChange={(v) => setDlForm({ ...dlForm, category: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="jeu">🎮 Jeu</SelectItem>
                      <SelectItem value="outil">🛠️ Outil</SelectItem>
                      <SelectItem value="musique">🎵 Musique</SelectItem>
                      <SelectItem value="video">🎬 Vidéo</SelectItem>
                      <SelectItem value="systeme">⚙️ Système</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="md:col-span-2">
                  <Label>Description</Label>
                  <Textarea rows={3} value={dlForm.description} onChange={(e) => setDlForm({ ...dlForm, description: e.target.value })} />
                </div>
                <div>
                  <Label>Image / Cover</Label>
                  <Input value={dlForm.image_url} onChange={(e) => setDlForm({ ...dlForm, image_url: e.target.value })} placeholder="URL ou téléverse" />
                  <Input type="file" accept="image/*" onChange={onDlFile("image_url")} disabled={dlUploading} className="mt-2" />
                </div>
                <div>
                  <Label>Taille (Mo)</Label>
                  <Input type="number" step="0.1" value={dlForm.size_mb} onChange={(e) => setDlForm({ ...dlForm, size_mb: e.target.value })} />
                </div>
                <div className="md:col-span-2">
                  <Label>Fichier à télécharger *</Label>
                  <Input required value={dlForm.file_url} onChange={(e) => setDlForm({ ...dlForm, file_url: e.target.value })} placeholder="URL directe (.ipa/.apk/.exe/.zip…) ou téléverse" />
                  <Input type="file" onChange={onDlFile("file_url")} disabled={dlUploading} className="mt-2" />
                  {dlUploading && <p className="text-xs text-muted-foreground mt-1 animate-pulse">Upload en cours…</p>}
                </div>
                <Button type="submit" className="md:col-span-2 shadow-red" disabled={dlUploading}>
                  {dlEditId ? "Enregistrer" : "Publier le téléchargement"}
                </Button>
              </form>
            </Card>

            <Card className="p-6 gradient-card">
              <h2 className="text-2xl text-display mb-4">Téléchargements ({downloads.length})</h2>
              <div className="space-y-2 max-h-[600px] overflow-y-auto">
                {downloads.length === 0 && <p className="text-sm text-muted-foreground">Aucun téléchargement encore. Ajoute le premier ci-dessus !</p>}
                {downloads.map((d) => (
                  <div key={d.id} className="flex items-center gap-3 p-3 bg-secondary/50 rounded-md">
                    {d.image_url
                      ? <img src={d.image_url} className="h-12 w-12 object-cover rounded" alt="" />
                      : <div className="h-12 w-12 rounded bg-primary/20 flex items-center justify-center">📦</div>}
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold truncate">{d.title} {d.version && <span className="text-xs text-muted-foreground">v{d.version}</span>}</div>
                      <div className="text-xs text-muted-foreground">{d.platform} · {d.category} · {d.size_mb ? `${d.size_mb} Mo · ` : ""}{d.downloads_count} DL</div>
                    </div>
                    <Button size="icon" variant="ghost" onClick={() => startDlEdit(d)}><Pencil className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" onClick={() => deleteDl(d.id, d.title)}><Trash2 className="h-4 w-4 text-primary" /></Button>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* REQUESTS */}
          <TabsContent value="requests">
            <Card className="p-6 gradient-card">
              <h2 className="text-2xl text-display mb-4">Demandes de films ({requests.length})</h2>
              <div className="space-y-2 max-h-[700px] overflow-y-auto">
                {requests.length === 0 && <p className="text-sm text-muted-foreground">Aucune demande.</p>}
                {requests.map((r) => (
                  <div key={r.id} className="p-3 bg-secondary/50 rounded-md">
                    <div className="flex items-start justify-between gap-2 mb-1 flex-wrap">
                      <div>
                        <span className="font-semibold">{r.title}</span>
                        {r.year && <span className="text-xs text-muted-foreground"> ({r.year})</span>}
                        <span className={`ml-2 text-xs px-2 py-0.5 rounded ${
                          r.status === "approved" ? "bg-green-500/20 text-green-400"
                          : r.status === "rejected" ? "bg-destructive/20 text-destructive"
                          : "bg-secondary text-muted-foreground"
                        }`}>{r.status}</span>
                      </div>
                      <div className="flex gap-1">
                        <Button size="icon" variant="ghost" title="Approuver" onClick={() => setRequestStatus(r.id, "approved")}><Check className="h-4 w-4 text-green-500" /></Button>
                        <Button size="icon" variant="ghost" title="Rejeter" onClick={() => setRequestStatus(r.id, "rejected")}><X className="h-4 w-4 text-primary" /></Button>
                        <Button size="icon" variant="ghost" onClick={() => deleteRequest(r.id)}><Trash2 className="h-4 w-4 text-primary" /></Button>
                      </div>
                    </div>
                    {r.note && <p className="text-sm text-foreground/80 whitespace-pre-wrap">{r.note}</p>}
                    <p className="text-xs text-muted-foreground mt-1">par {r.profiles?.display_name ?? "?"} · {new Date(r.created_at).toLocaleString("fr-FR")}</p>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* NOTIFICATIONS */}
          <TabsContent value="notifs">
            <Card className="p-6 mb-6 gradient-card">
              <h2 className="text-2xl text-display mb-4">Publier une annonce</h2>
              <div className="grid gap-3">
                <div><Label>Titre *</Label><Input value={notifForm.title} onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })} placeholder="ex: Nouveau jeu disponible !" /></div>
                <div><Label>Contenu</Label><Textarea rows={3} value={notifForm.body} onChange={(e) => setNotifForm({ ...notifForm, body: e.target.value })} /></div>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={postNotif} className="shadow-red"><Send className="h-4 w-4 mr-2" />Publier (annonce globale)</Button>
                  <Button onClick={broadcastToAll} variant="secondary"><Bell className="h-4 w-4 mr-2" />📢 Pousser à TOUS (cloche)</Button>
                </div>
              </div>
            </Card>
            <Card className="p-6 gradient-card">
              <h2 className="text-2xl text-display mb-4">Annonces ({notifs.length})</h2>
              <div className="space-y-2 max-h-[600px] overflow-y-auto">
                {notifs.length === 0 && <p className="text-sm text-muted-foreground">Aucune annonce.</p>}
                {notifs.map((n) => (
                  <div key={n.id} className="p-3 bg-secondary/50 rounded-md flex items-start gap-3">
                    <Bell className="h-4 w-4 text-primary mt-1" />
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold">{n.title}</div>
                      {n.body && <p className="text-sm text-foreground/80 whitespace-pre-wrap">{n.body}</p>}
                      <p className="text-xs text-muted-foreground mt-1">{new Date(n.created_at).toLocaleString("fr-FR")}</p>
                    </div>
                    <Button size="icon" variant="ghost" onClick={() => deleteNotif(n.id)}><Trash2 className="h-4 w-4 text-primary" /></Button>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* LOGS */}
          <TabsContent value="logs">
            <Card className="p-6 gradient-card">
              <h2 className="text-2xl text-display mb-4 flex items-center gap-2">
                <ScrollText className="h-6 w-6 text-primary" /> Journal admin ({logs.length})
              </h2>
              <div className="space-y-1 max-h-[700px] overflow-y-auto">
                {logs.length === 0 && <p className="text-sm text-muted-foreground">Aucune action.</p>}
                {logs.map((l: any) => (
                  <div key={l.id} className="text-xs p-2 bg-secondary/30 rounded flex justify-between gap-2">
                    <span className="min-w-0 truncate">
                      <span className="text-primary font-mono">{l.action}</span>
                      {l.admin_name && <span className="text-foreground/80"> par <strong>{l.admin_name}</strong></span>}
                      {(l.details?.title || l.details?.name || l.details?.count) && (
                        <span className="text-muted-foreground"> — {l.details?.title || l.details?.name || `${l.details?.count} élément(s)`}</span>
                      )}
                    </span>
                    <span className="text-muted-foreground shrink-0">{new Date(l.created_at).toLocaleString("fr-FR")}</span>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* LIVE & EXPORT */}
          <TabsContent value="live">
            <div className="grid lg:grid-cols-2 gap-4">
              <Card className="p-6 gradient-card">
                <h2 className="text-2xl text-display mb-4 flex items-center gap-2">
                  <Sparkles className="h-6 w-6 text-primary" /> Présence temps réel
                </h2>
                <LiveStats />
              </Card>
              <Card className="p-6 gradient-card">
                <h2 className="text-2xl text-display mb-4 flex items-center gap-2">
                  <DLIcon className="h-6 w-6 text-primary" /> Export CSV
                </h2>
                <p className="text-sm text-muted-foreground mb-4">Télécharge n'importe quelle table au format CSV (Excel-friendly).</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" onClick={() => exportTable("profiles")}><Users className="h-4 w-4 mr-2" />Utilisateurs</Button>
                  <Button variant="outline" onClick={() => exportTable("movies")}><Film className="h-4 w-4 mr-2" />Films</Button>
                  <Button variant="outline" onClick={() => exportTable("login_attempts")}><Shield className="h-4 w-4 mr-2" />Connexions</Button>
                  <Button variant="outline" onClick={() => exportTable("admin_logs")}><ScrollText className="h-4 w-4 mr-2" />Journal admin</Button>
                  <Button variant="outline" onClick={() => exportTable("downloads")}><DLIcon className="h-4 w-4 mr-2" />Téléchargements</Button>
                  <Button variant="outline" onClick={() => exportTable("film_requests")}><Inbox className="h-4 w-4 mr-2" />Demandes</Button>
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* IMPORT IPTV */}
          <TabsContent value="iptv">
            <IptvImportPanel />
          </TabsContent>

          {/* IMPORT TMDB */}
          <TabsContent value="tmdb">
            <TmdbImportPanel />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number | string }) {
  return (
    <Card className="p-4 gradient-card">
      <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">{icon}{label}</div>
      <div className="text-3xl font-bold text-display">{value.toLocaleString("fr-FR")}</div>
    </Card>
  );
}

function LiveStats() {
  const { user } = useAuth();
  const [count, setCount] = useState(0);
  const [list, setList] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => {
    if (!user) return;
    const channel = supabase.channel("global-presence", { config: { presence: { key: user.id } } });
    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState() as Record<string, any[]>;
        const items: { id: string; name: string }[] = [];
        for (const [k, arr] of Object.entries(state)) {
          const first = arr[0] as any;
          items.push({ id: k, name: first?.name ?? "?" });
        }
        setList(items);
        setCount(items.length);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({ user_id: user.id, name: (user.user_metadata as any)?.display_name ?? user.email });
        }
      });
    return () => { supabase.removeChannel(channel); };
  }, [user]);
  return (
    <div>
      <div className="flex items-baseline gap-3 mb-4">
        <span className="text-5xl font-bold text-primary">{count}</span>
        <span className="text-sm text-muted-foreground">utilisateur{count > 1 ? "s" : ""} en ligne</span>
      </div>
      <div className="space-y-1 max-h-72 overflow-y-auto">
        {list.map((u) => (
          <div key={u.id} className="text-xs p-2 bg-secondary/30 rounded flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-mono">{u.name}</span>
          </div>
        ))}
        {list.length === 0 && <p className="text-xs text-muted-foreground">Personne en ligne pour le moment.</p>}
      </div>
    </div>
  );
}

function SignupChart({ data }: { data: { day: string; n: number }[] }) {
  if (!data?.length) return <p className="text-sm text-muted-foreground">Pas de données.</p>;
  const max = Math.max(...data.map((d) => d.n), 1);
  return (
    <div className="flex items-end gap-1 h-24">
      {data.map((d) => (
        <div key={d.day} className="flex-1 flex flex-col items-center gap-1" title={`${d.day}: ${d.n}`}>
          <div className="w-full bg-primary/80 rounded-t hover:bg-primary transition" style={{ height: `${(d.n / max) * 100}%`, minHeight: 2 }} />
        </div>
      ))}
    </div>
  );
}

function IptvImportPanel() {
  const runImport = useServerFn(runIptvImport);
  const fetchStats = useServerFn(iptvStats);
  const [stats, setStats] = useState<any>(null);
  const [running, setRunning] = useState(false);
  const [opts, setOpts] = useState({
    includeMovies: true,
    includeSeries: true,
    includeLive: true,
    maxMovies: 2000,
    maxSeries: 500,
    maxLive: 1000,
  });

  const reload = async () => {
    try {
      const s = await fetchStats({});
      setStats(s);
    } catch (e: any) {
      toast.error(e?.message || "Erreur stats");
    }
  };

  useEffect(() => { reload(); }, []);

  const handleRun = async () => {
    setRunning(true);
    toast.info("Import IPTV en cours… ça peut prendre 1-2 minutes.");
    try {
      const res = await runImport({ data: opts });
      toast.success(
        `Import OK · ${res.moviesAdded} films, ${res.seriesAdded} séries, ${res.liveAdded} chaînes`
      );
      await reload();
    } catch (e: any) {
      toast.error(e?.message || "Erreur import");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="p-6 gradient-card">
        <h2 className="text-2xl text-display mb-2 flex items-center gap-2">
          <DLIcon className="h-6 w-6 text-primary" /> Import IPTV (Xtream Codes)
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          Récupère automatiquement films, séries et chaînes Live depuis ton serveur IPTV. Les doublons sont ignorés.
        </p>

        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            <StatCard icon={<Film className="h-4 w-4" />} label="Films IPTV" value={stats.movies} />
            <StatCard icon={<Tag className="h-4 w-4" />} label="Séries" value={stats.series} />
            <StatCard icon={<ScrollText className="h-4 w-4" />} label="Épisodes" value={stats.episodes} />
            <StatCard icon={<Sparkles className="h-4 w-4" />} label="Chaînes Live" value={stats.live} />
          </div>
        )}

        <div className="grid sm:grid-cols-3 gap-4 mb-6">
          <label className="flex items-center gap-2 p-3 rounded-lg border border-border cursor-pointer">
            <input
              type="checkbox"
              checked={opts.includeMovies}
              onChange={(e) => setOpts({ ...opts, includeMovies: e.target.checked })}
            />
            <span className="text-sm">Films VOD</span>
          </label>
          <label className="flex items-center gap-2 p-3 rounded-lg border border-border cursor-pointer">
            <input
              type="checkbox"
              checked={opts.includeSeries}
              onChange={(e) => setOpts({ ...opts, includeSeries: e.target.checked })}
            />
            <span className="text-sm">Séries</span>
          </label>
          <label className="flex items-center gap-2 p-3 rounded-lg border border-border cursor-pointer">
            <input
              type="checkbox"
              checked={opts.includeLive}
              onChange={(e) => setOpts({ ...opts, includeLive: e.target.checked })}
            />
            <span className="text-sm">Chaînes Live</span>
          </label>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 mb-6">
          <div>
            <Label>Max films</Label>
            <Input type="number" value={opts.maxMovies} onChange={(e) => setOpts({ ...opts, maxMovies: Number(e.target.value) })} />
          </div>
          <div>
            <Label>Max séries</Label>
            <Input type="number" value={opts.maxSeries} onChange={(e) => setOpts({ ...opts, maxSeries: Number(e.target.value) })} />
          </div>
          <div>
            <Label>Max chaînes</Label>
            <Input type="number" value={opts.maxLive} onChange={(e) => setOpts({ ...opts, maxLive: Number(e.target.value) })} />
          </div>
        </div>

        <Button onClick={handleRun} disabled={running} size="lg" className="w-full sm:w-auto">
          <DLIcon className="h-5 w-5 mr-2" />
          {running ? "Import en cours…" : "🚀 Lancer l'import maintenant"}
        </Button>

        {stats?.lastImport && (
          <div className="mt-6 text-xs text-muted-foreground">
            Dernier import : {new Date(stats.lastImport.started_at).toLocaleString("fr-FR")} ·
            statut <b>{stats.lastImport.status}</b> ·
            {stats.lastImport.movies_added} films, {stats.lastImport.series_added} séries, {stats.lastImport.live_added} chaînes
            {stats.lastImport.error && <div className="text-destructive mt-1">{stats.lastImport.error}</div>}
          </div>
        )}
      </Card>

      <Card className="p-6 gradient-card">
        <h3 className="font-semibold mb-2">💡 Astuce</h3>
        <p className="text-sm text-muted-foreground">
          Pour les épisodes de chaque série, va sur la page de la série après l'import et clique sur "Importer les épisodes" — c'est fait à la demande pour éviter de tout charger d'un coup.
        </p>
      </Card>
    </div>
  );
}

