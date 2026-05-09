import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

type Manifest = {
  contentType?: string;
  fileSize?: number;
  fileName?: string;
  chunks?: { path: string; size: number }[];
};

const MAX_RESPONSE_BYTES = 4 * 1024 * 1024; // 4MB cap to stay within Worker memory limits

const guessContentType = (manifest: Manifest) => {
  if (manifest.contentType && manifest.contentType !== "application/octet-stream") return manifest.contentType;
  const ext = (manifest.fileName || "").split(".").pop()?.toLowerCase();
  if (ext === "mkv") return "video/x-matroska";
  if (ext === "webm") return "video/webm";
  if (ext === "mov") return "video/quicktime";
  return "video/mp4";
};

const parseRange = (range: string | null, totalSize: number) => {
  if (!range) return { start: 0, end: totalSize - 1, explicit: false };
  const match = range.match(/^bytes=(\d*)-(\d*)$/);
  if (!match) return { start: 0, end: totalSize - 1, explicit: false };
  const start = match[1] ? Number(match[1]) : 0;
  const end = match[2] ? Math.min(Number(match[2]), totalSize - 1) : totalSize - 1;
  return { start, end, explicit: true };
};

export const Route = createFileRoute("/api/public/video/$id")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        // === AUTH: token in ?t= query param (video tag can't send Authorization header) ===
        const url = new URL(request.url);
        const token = url.searchParams.get("t");
        if (!token) return new Response("Unauthorized", { status: 401 });
        const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
        if (userErr || !userData?.user) return new Response("Unauthorized", { status: 401 });

        // Optionnel : vérifier que l'utilisateur n'est pas banni
        const { data: ban } = await supabaseAdmin
          .from("banned_users")
          .select("user_id")
          .eq("user_id", userData.user.id)
          .maybeSingle();
        if (ban) return new Response("Forbidden", { status: 403 });

        const { data: movie, error: movieError } = await supabaseAdmin
          .from("movies")
          .select("video_url")
          .eq("id", params.id)
          .maybeSingle();

        if (movieError || !movie?.video_url) return new Response("Not found", { status: 404 });

        if (!movie.video_url.startsWith("chunked://videos/")) {
          return Response.redirect(movie.video_url, 302);
        }

        const manifestPath = movie.video_url.replace("chunked://videos/", "");
        const { data: manifestFile, error: manifestError } = await supabaseAdmin.storage
          .from("videos")
          .download(manifestPath);

        if (manifestError || !manifestFile) return new Response("Video manifest not found", { status: 404 });

        const manifest = JSON.parse(await manifestFile.text()) as Manifest;
        const chunks = manifest.chunks ?? [];
        const totalSize = manifest.fileSize ?? chunks.reduce((sum, chunk) => sum + chunk.size, 0);
        if (!chunks.length || totalSize <= 0) return new Response("Video chunks not found", { status: 404 });

        const contentType = guessContentType(manifest);
        const rangeHeader = request.headers.get("range");
        let { start, end, explicit } = parseRange(rangeHeader, totalSize);

        if (start < 0 || start >= totalSize) {
          return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${totalSize}` } });
        }

        // Cap each response to avoid loading huge buffers in the Worker.
        end = Math.min(end, start + MAX_RESPONSE_BYTES - 1, totalSize - 1);
        const isPartial = explicit || end < totalSize - 1 || start > 0;

        let offset = 0;
        const parts: BlobPart[] = [];
        for (const chunk of chunks) {
          const chunkStart = offset;
          const chunkEnd = offset + chunk.size - 1;
          offset += chunk.size;

          if (chunkEnd < start) continue;
          if (chunkStart > end) break;

          const { data: chunkFile, error: chunkError } = await supabaseAdmin.storage
            .from("videos")
            .download(chunk.path);

          if (chunkError || !chunkFile) return new Response("Video chunk missing", { status: 404 });

          const sliceStart = Math.max(0, start - chunkStart);
          const sliceEnd = Math.min(chunk.size, end - chunkStart + 1);
          parts.push(chunkFile.slice(sliceStart, sliceEnd));
        }

        const body = new Blob(parts);
        const headers: Record<string, string> = {
          "Content-Type": contentType,
          "Accept-Ranges": "bytes",
          "Content-Length": String(end - start + 1),
          "Cache-Control": "public, max-age=3600",
        };
        if (isPartial) headers["Content-Range"] = `bytes ${start}-${end}/${totalSize}`;
        return new Response(body, { status: isPartial ? 206 : 200, headers });
      },
    },
  },
});
