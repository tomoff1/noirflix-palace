import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

type Manifest = {
  contentType?: string;
  fileSize?: number;
  chunks?: { path: string; size: number }[];
};

const parseRange = (range: string | null, totalSize: number) => {
  if (!range) return { start: 0, end: totalSize - 1, partial: false };
  const match = range.match(/^bytes=(\d*)-(\d*)$/);
  if (!match) return { start: 0, end: totalSize - 1, partial: false };
  const start = match[1] ? Number(match[1]) : 0;
  const end = match[2] ? Math.min(Number(match[2]), totalSize - 1) : totalSize - 1;
  return { start, end, partial: true };
};

const headersFor = (contentType: string, totalSize: number, start: number, end: number, partial: boolean) => ({
  "Content-Type": contentType,
  "Accept-Ranges": "bytes",
  "Content-Length": String(end - start + 1),
  ...(partial ? { "Content-Range": `bytes ${start}-${end}/${totalSize}` } : {}),
});

export const Route = createFileRoute("/api/public/video/$id")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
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

        const { start, end, partial } = parseRange(request.headers.get("range"), totalSize);
        if (start > end || start >= totalSize) {
          return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${totalSize}` } });
        }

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

        return new Response(new Blob(parts), {
          status: partial ? 206 : 200,
          headers: headersFor(manifest.contentType || "video/mp4", totalSize, start, end, partial),
        });
      },
    },
  },
});
