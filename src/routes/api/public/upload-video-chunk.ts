import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const isSafeVideoPath = (path: string | null) => {
  if (!path) return false;
  if (path.includes("..") || path.startsWith("/") || path.includes("//")) return false;
  return /^chunked\/[a-f0-9-]+\/(part-\d{5}\.[a-z0-9]+\.part|manifest\.json)$/i.test(path);
};

const requireAdmin = async (request: Request) => {
  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) return { error: new Response("Non authentifié", { status: 401 }) };

  const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
  if (userError || !userData.user) return { error: new Response("Session invalide", { status: 401 }) };

  const { data: role, error: roleError } = await supabaseAdmin
    .from("user_roles")
    .select("id")
    .eq("user_id", userData.user.id)
    .eq("role", "admin")
    .maybeSingle();

  if (roleError || !role) return { error: new Response("Admin requis", { status: 403 }) };
  return { userId: userData.user.id };
};

export const Route = createFileRoute("/api/public/upload-video-chunk")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const admin = await requireAdmin(request);
        if (admin.error) return admin.error;

        const path = request.headers.get("x-upload-path");
        if (!isSafeVideoPath(path)) return new Response("Chemin upload invalide", { status: 400 });

        const file = await request.blob();
        if (file.size > 6 * 1024 * 1024) return new Response("Morceau trop gros", { status: 413 });

        const { error } = await supabaseAdmin.storage.from("videos").upload(path!, file, {
          contentType: request.headers.get("content-type") || "application/octet-stream",
          upsert: true,
        });

        if (error) return new Response(error.message, { status: 500 });
        return Response.json({ ok: true });
      },
    },
  },
});
