import { createFileRoute, useNavigate } from "@tanstack/react-router";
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
import { Trash2, Shield, ScrollText, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { logAdminAction } from "@/lib/admin-log";

export const Route = createFileRoute("/admin")({
  component: Admin,
});

function Admin() {
  const { user, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const [cats, setCats] = useState<any[]>([]);
  const [movies, setMovies] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [suspicious, setSuspicious] = useState<any[]>([]);
  const [recentAttempts, setRecentAttempts] = useState<any[]>([]);
  const [form, setForm] = useState({
    title: "", description: "", poster_url: "", backdrop_url: "", video_url: "",
    duration_minutes: "", release_year: "", category_id: "", featured: false,
  });
  const [makeAdminEmail, setMakeAdminEmail] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadMessage, setUploadMessage] = useState("");

  const reload = async () => {
    const { data: c } = await supabase.from("categories").select("*").order("name");
    const { data: m } = await supabase.from("movies").select("*, categories(name)").order("created_at", { ascending: false });
    const { data: l } = await supabase.from("admin_logs").select("*").order("created_at", { ascending: false }).limit(50);
    const { data: s } = await supabase.rpc("suspicious_login_emails");
    const { data: a } = await supabase.from("login_attempts").select("*").order("created_at", { ascending: false }).limit(30);
    setCats(c ?? []); setMovies(m ?? []); setLogs(l ?? []); setSuspicious(s ?? []); setRecentAttempts(a ?? []);
  };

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
          <p className="text-muted-foreground mb-6">Pour vous attribuer le rôle admin, utilisez le formulaire ci-dessous depuis un compte déjà admin, ou demandez à un admin existant.</p>
          <p className="text-xs text-muted-foreground">Pour le tout premier admin, ajoutez votre user_id manuellement via la base de données.</p>
        </div>
      </div>
    );
  }

  const uploadFile = async (file: File, bucket: "videos" | "posters") => {
    const ext = file.name.split(".").pop();
    const path = `${crypto.randomUUID()}.${ext}`;
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("Non authentifié");

    if (bucket === "videos" && file.size > 40 * 1024 * 1024) {
      return uploadLargeVideoInChunks(file);
    }

    setProgress(0);
    setUploadMessage(`Préparation de l'upload de ${file.name}...`);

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

    if (!response.ok) {
      throw new Error(await response.text());
    }

    setProgress(100);
    setUploadMessage("Upload terminé");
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
          body,
          signal: controller.signal,
        });

        if (!response.ok) throw new Error(await response.text());
      } catch (error: any) {
        if (attempt < maxRetries) {
          await new Promise((resolve) => window.setTimeout(resolve, 1000 * attempt * attempt));
          return uploadChunk(chunkPath, body, contentType, attempt + 1);
        }
        const reason = error?.name === "AbortError" ? "délai dépassé" : error?.message || "erreur réseau";
        throw new Error(`Upload bloqué sur ${chunkPath.split("/").pop()} : ${reason}`);
      } finally {
        window.clearTimeout(timeout);
      }
    };

    setProgress(0);
    setUploadMessage(`Gros film détecté : upload rapide en ${totalChunks} morceaux...`);

    let completedChunks = 0;
    let nextChunkIndex = 0;
    const uploadWorker = async () => {
      while (nextChunkIndex < totalChunks) {
        const index = nextChunkIndex;
        nextChunkIndex += 1;

        const start = index * chunkSize;
        const end = Math.min(start + chunkSize, file.size);
        const chunk = file.slice(start, end);
        const chunkPath = `chunked/${uploadId}/part-${String(index).padStart(5, "0")}.${ext}.part`;
        await uploadChunk(chunkPath, chunk);

        chunks[index] = { path: chunkPath, size: chunk.size };
        completedChunks += 1;
        const percent = Math.min(99, Math.floor((completedChunks / totalChunks) * 100));
        setProgress(percent);
        setUploadMessage(`Upload gros film rapide... ${percent}% (${completedChunks}/${totalChunks})`);
      }
    };

    await Promise.all(
      Array.from({ length: Math.min(concurrentUploads, totalChunks) }, () => uploadWorker()),
    );

    if (chunks.some((chunk) => !chunk)) throw new Error("Upload incomplet, réessaie avec une connexion stable.");

    const manifestPath = `chunked/${uploadId}/manifest.json`;
    const manifest = {
      version: 1,
      fileName: file.name,
      fileSize: file.size,
      contentType: file.type || (ext.toLowerCase() === "mkv" ? "video/x-matroska" : "video/mp4"),
      chunkSize,
      chunks,
    };

    await uploadChunk(
      manifestPath,
      new Blob([JSON.stringify(manifest)], { type: "application/json" }),
      "application/json",
    );
    setProgress(100);
    setUploadMessage("Gros film uploadé, tu peux ajouter le film.");
    window.setTimeout(() => setProgress(0), 500);
    return `chunked://videos/${manifestPath}`;
  };

  const handleVideoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    try { const url = await uploadFile(file, "videos"); setForm((f) => ({ ...f, video_url: url })); toast.success("Vidéo uploadée"); }
    catch (err: any) { setUploadMessage(`Erreur upload : ${err.message}`); toast.error(err.message); }
    finally { setUploading(false); }
  };

  const handlePosterFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    try { const url = await uploadFile(file, "posters"); setForm((f) => ({ ...f, poster_url: url })); toast.success("Poster uploadé"); }
    catch (err: any) { setUploadMessage(`Erreur upload : ${err.message}`); toast.error(err.message); }
    finally { setUploading(false); }
  };

  const handleBackdropFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    try { const url = await uploadFile(file, "posters"); setForm((f) => ({ ...f, backdrop_url: url })); toast.success("Image uploadée"); }
    catch (err: any) { setUploadMessage(`Erreur upload : ${err.message}`); toast.error(err.message); }
    finally { setUploading(false); }
  };

  const addMovie = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("movies").insert({
      title: form.title,
      description: form.description || null,
      poster_url: form.poster_url || null,
      backdrop_url: form.backdrop_url || null,
      video_url: form.video_url,
      duration_minutes: form.duration_minutes ? parseInt(form.duration_minutes) : null,
      release_year: form.release_year ? parseInt(form.release_year) : null,
      category_id: form.category_id || null,
      featured: form.featured,
    });
    if (error) return toast.error(error.message);
    await logAdminAction("create_movie", "movie", null as any, { title: form.title });
    toast.success("Film ajouté");
    setForm({ title: "", description: "", poster_url: "", backdrop_url: "", video_url: "", duration_minutes: "", release_year: "", category_id: "", featured: false });
    reload();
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
    if (!profile) return toast.error("Utilisateur introuvable (cherche par display_name)");
    const { error } = await supabase.from("user_roles").insert({ user_id: profile.id, role: "admin" });
    if (error) return toast.error(error.message);
    await logAdminAction("grant_admin", "user", profile.id, { name: makeAdminEmail });
    toast.success("Admin attribué"); setMakeAdminEmail("");
    reload();
  };

  return (
    <div className="min-h-screen pb-20">
      <Navbar />
      <div className="pt-24 px-4 md:px-12 max-w-6xl mx-auto">
        <h1 className="text-display text-4xl md:text-5xl mb-8 flex items-center gap-3">
          <Shield className="h-8 w-8 text-primary" /> Espace Admin
        </h1>

        <Card className="p-6 mb-8 gradient-card">
          <h2 className="text-2xl text-display mb-4">Ajouter un film</h2>
          <form onSubmit={addMovie} className="grid md:grid-cols-2 gap-4">
            <div><Label>Titre *</Label><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <div>
              <Label>Catégorie</Label>
              <Select value={form.category_id} onValueChange={(v) => setForm({ ...form, category_id: v })}>
                <SelectTrigger><SelectValue placeholder="Choisir..." /></SelectTrigger>
                <SelectContent>{cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="md:col-span-2"><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div>
              <Label>Poster (2:3)</Label>
              <Input value={form.poster_url} onChange={(e) => setForm({ ...form, poster_url: e.target.value })} placeholder="URL ou upload" />
              <Input type="file" accept="image/*" onChange={handlePosterFile} disabled={uploading} className="mt-2" />
            </div>
            <div>
              <Label>Image Backdrop (16:9)</Label>
              <Input value={form.backdrop_url} onChange={(e) => setForm({ ...form, backdrop_url: e.target.value })} placeholder="URL ou upload" />
              <Input type="file" accept="image/*" onChange={handleBackdropFile} disabled={uploading} className="mt-2" />
            </div>
            <div className="md:col-span-2">
              <Label>Vidéo (mp4) *</Label>
              <Input required value={form.video_url} onChange={(e) => setForm({ ...form, video_url: e.target.value })} placeholder="URL ou upload" />
              <Input type="file" accept="video/*,.mkv" onChange={handleVideoFile} disabled={uploading} className="mt-2" />
              {uploadMessage && <p className="text-xs text-muted-foreground mt-1">{uploadMessage}</p>}
            </div>
            <div><Label>Durée (min)</Label><Input type="number" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })} /></div>
            <div><Label>Année</Label><Input type="number" value={form.release_year} onChange={(e) => setForm({ ...form, release_year: e.target.value })} /></div>
            <label className="flex items-center gap-2 md:col-span-2"><input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> En vedette (Hero)</label>
            <Button type="submit" className="md:col-span-2 shadow-red">Ajouter le film</Button>
          </form>
        </Card>

        <Card className="p-6 mb-8 gradient-card">
          <h2 className="text-2xl text-display mb-4">Promouvoir un utilisateur en admin</h2>
          <div className="flex gap-2">
            <Input placeholder="display_name de l'utilisateur" value={makeAdminEmail} onChange={(e) => setMakeAdminEmail(e.target.value)} />
            <Button onClick={grantAdmin}>Attribuer admin</Button>
          </div>
        </Card>

        <Card className="p-6 gradient-card">
          <h2 className="text-2xl text-display mb-4">Catalogue ({movies.length})</h2>
          <div className="space-y-2">
            {movies.map((m) => (
              <div key={m.id} className="flex items-center gap-3 p-3 bg-secondary/50 rounded-md">
                {m.poster_url && <img src={m.poster_url} className="h-14 w-10 object-cover rounded" alt="" />}
                <div className="flex-1 min-w-0">
                  <div className="font-semibold truncate">{m.title}</div>
                  <div className="text-xs text-muted-foreground">{m.categories?.name} · {m.release_year} · {m.views_count ?? 0} vues</div>
                </div>
                <Button size="icon" variant="ghost" onClick={() => deleteMovie(m.id)}><Trash2 className="h-4 w-4 text-primary" /></Button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6 mt-8 gradient-card">
          <h2 className="text-2xl text-display mb-4 flex items-center gap-2">
            <ScrollText className="h-6 w-6 text-primary" /> Journal admin ({logs.length})
          </h2>
          <div className="space-y-1 max-h-96 overflow-y-auto">
            {logs.length === 0 && <p className="text-sm text-muted-foreground">Aucune action enregistrée.</p>}
            {logs.map((l) => (
              <div key={l.id} className="text-xs p-2 bg-secondary/30 rounded flex justify-between gap-2">
                <span><span className="text-primary font-mono">{l.action}</span> {l.details?.title || l.details?.name || ""}</span>
                <span className="text-muted-foreground shrink-0">{new Date(l.created_at).toLocaleString("fr-FR")}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6 mt-8 gradient-card border-primary/30">
          <h2 className="text-2xl text-display mb-4 flex items-center gap-2">
            <AlertTriangle className="h-6 w-6 text-primary" /> Sécurité — Tentatives suspectes
          </h2>
          {suspicious.length === 0 ? (
            <p className="text-sm text-muted-foreground mb-4">Aucune activité suspecte (5+ échecs/heure) détectée.</p>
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
            {recentAttempts.length === 0 && <p className="text-xs text-muted-foreground">Aucune tentative enregistrée.</p>}
            {recentAttempts.map((a) => (
              <div key={a.id} className="text-xs p-2 bg-secondary/30 rounded flex justify-between gap-2">
                <span className="truncate">
                  <span className={a.success ? "text-green-500" : "text-primary"}>
                    {a.success ? "✓" : "✗"}
                  </span>{" "}
                  <span className="font-mono">{a.email}</span>
                  {a.ip_address && <span className="text-muted-foreground"> · {a.ip_address}</span>}
                </span>
                <span className="text-muted-foreground shrink-0">{new Date(a.created_at).toLocaleString("fr-FR")}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
