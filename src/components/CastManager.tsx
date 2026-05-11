import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Trash2, Plus } from "lucide-react";
import { toast } from "sonner";

type CastItem = {
  id: string;
  movie_id: string;
  actor_name: string;
  role_name: string | null;
  photo_url: string | null;
  position: number;
};

export function CastManager({ movieId }: { movieId: string }) {
  const [cast, setCast] = useState<CastItem[]>([]);
  const [form, setForm] = useState({ actor_name: "", role_name: "", photo_url: "" });

  const load = async () => {
    const { data } = await supabase.from("movie_cast").select("*").eq("movie_id", movieId).order("position");
    setCast((data as CastItem[]) ?? []);
  };

  useEffect(() => { load(); }, [movieId]);

  const add = async () => {
    if (!form.actor_name.trim()) return toast.error("Nom de l'acteur requis");
    const { error } = await supabase.from("movie_cast").insert({
      movie_id: movieId,
      actor_name: form.actor_name.trim(),
      role_name: form.role_name.trim() || null,
      photo_url: form.photo_url.trim() || null,
      position: cast.length,
    });
    if (error) return toast.error(error.message);
    setForm({ actor_name: "", role_name: "", photo_url: "" });
    toast.success("Acteur ajouté");
    load();
  };

  const remove = async (id: string) => {
    await supabase.from("movie_cast").delete().eq("id", id);
    load();
  };

  return (
    <div className="space-y-3">
      <div className="grid md:grid-cols-3 gap-2">
        <div><Label className="text-xs">Acteur</Label><Input value={form.actor_name} onChange={(e) => setForm({ ...form, actor_name: e.target.value })} placeholder="Samy Naceri" /></div>
        <div><Label className="text-xs">Rôle</Label><Input value={form.role_name} onChange={(e) => setForm({ ...form, role_name: e.target.value })} placeholder="Daniel Morales" /></div>
        <div><Label className="text-xs">Photo (URL)</Label><Input value={form.photo_url} onChange={(e) => setForm({ ...form, photo_url: e.target.value })} placeholder="https://…" /></div>
      </div>
      <Button type="button" size="sm" onClick={add} className="gap-1"><Plus className="h-3 w-3" /> Ajouter au casting</Button>

      <div className="space-y-1.5 max-h-72 overflow-y-auto">
        {cast.length === 0 && <p className="text-xs text-muted-foreground italic">Aucun acteur pour ce film.</p>}
        {cast.map((c) => (
          <div key={c.id} className="flex items-center gap-3 p-2 bg-secondary/50 rounded-md">
            {c.photo_url ? (
              <img src={c.photo_url} alt={c.actor_name} className="h-9 w-9 rounded-full object-cover" />
            ) : (
              <div className="h-9 w-9 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold">{c.actor_name[0]?.toUpperCase()}</div>
            )}
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold truncate">{c.actor_name}</div>
              {c.role_name && <div className="text-xs text-muted-foreground truncate">Rôle : {c.role_name}</div>}
            </div>
            <Button type="button" size="icon" variant="ghost" onClick={() => remove(c.id)}><Trash2 className="h-4 w-4 text-primary" /></Button>
          </div>
        ))}
      </div>
    </div>
  );
}
