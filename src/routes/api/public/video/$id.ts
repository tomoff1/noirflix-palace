import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { proxyRemoteMedia } from "@/lib/media-proxy.server";

type Manifest = {
  contentType?: string;
  fileSize?: number;
  fileName?: string;
  chunks?: { path: string; size: number }[];
};

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Range, Content-Type, Authorization, X-Requested-With, Accept, Origin",
  "Access-Control-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges, Content-Type",
  "Access-Control-Max-Age": "86400",
};

const withCors = (response: Response) => {
  const headers = new Headers(response.headers);
  Object.entries(CORS_HEADERS).forEach(([key, value]) => headers.set(key, value));
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
};

// On garde la cap basse pour iOS Safari : il ouvre beaucoup de requêtes Range
// en parallèle et on ne veut pas saturer le Worker.
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024; // 2MB par réponse

const guessContentType = (manifest: Manifest) => {
  if (manifest.contentType && manifest.contentType !== "application/octet-stream") return manifest.contentType;
  const ext = (manifest.fileName || "").split(".").pop()?.toLowerCase();
  if (ext === "mkv") return "video/x-matroska";
  if (ext === "webm") return "video/webm";
  if (ext === "mov") return "video/quicktime";
  return "video/mp4";
};

const guessRemoteContentType = (videoUrl: string, upstreamType: string | null) => {
  if (upstreamType && upstreamType !== "application/octet-stream") return upstreamType;
  const pathname = new URL(videoUrl).pathname.toLowerCase();
  if (pathname.endsWith(".mkv")) return "video/x-matroska";
  if (pathname.endsWith(".webm")) return "video/webm";
  if (pathname.endsWith(".mov")) return "video/quicktime";
  if (pathname.endsWith(".m3u8")) return "application/vnd.apple.mpegurl";
  return "video/mp4";
};

const proxyRemoteVideo = async (request: Request, videoUrl: string) => {
  const target = new URL(videoUrl);
  if (target.protocol !== "http:" && target.protocol !== "https:") {
    return withCors(new Response("Video URL invalide", { status: 400 }));
  }

  const isPlaylist = target.pathname.toLowerCase().endsWith(".m3u8");
  if (isPlaylist) {
    const upstream = await fetch(target, { headers: { "User-Agent": "Mozilla/5.0", Accept: "application/vnd.apple.mpegurl,*/*" } });
    if (!upstream.ok) return withCors(new Response("Source vidéo indisponible", { status: upstream.status || 502 }));
    const body = await upstream.text();
    const base = new URL(videoUrl);
    const rewritten = body.replace(/^(?!#)(\S+)$/gm, (line) => {
      const absolute = new URL(line.trim(), base).toString();
      return `/api/public/video-proxy?u=${encodeURIComponent(absolute)}`;
    });
    return withCors(new Response(rewritten, { headers: { "Content-Type": "application/vnd.apple.mpegurl", "Cache-Control": "private, no-store" } }));
  }

  const requestedRange = request.headers.get("range") || "bytes=0-";
  const match = requestedRange.match(/^bytes=(\d*)-(\d*)$/);
  const start = match?.[1] ? Number(match[1]) : 0;
  const requestedEnd = match?.[2] ? Number(match[2]) : start + MAX_RESPONSE_BYTES - 1;
  const end = Math.min(requestedEnd, start + MAX_RESPONSE_BYTES - 1);
  const range = Number.isFinite(start) && Number.isFinite(end) ? `bytes=${start}-${end}` : `bytes=0-${MAX_RESPONSE_BYTES - 1}`;
  const upstream = await fetch(target, {
    headers: {
      Range: range,
      "User-Agent": "Mozilla/5.0",
      Accept: "video/*,*/*;q=0.8",
    },
  });

  if (!upstream.ok && upstream.status !== 206) {
    return withCors(new Response("Source vidéo indisponible", { status: upstream.status || 502 }));
  }

  const headers: Record<string, string> = {
    "Content-Type": guessRemoteContentType(videoUrl, upstream.headers.get("content-type")),
    "Accept-Ranges": upstream.headers.get("accept-ranges") || "bytes",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  const contentLength = upstream.headers.get("content-length");
  const contentRange = upstream.headers.get("content-range");
  if (contentLength) headers["Content-Length"] = contentLength;
  if (contentRange) headers["Content-Range"] = contentRange;

  return withCors(new Response(upstream.body, {
    status: upstream.status === 206 || contentRange ? 206 : 200,
    headers,
  }));
};

const parseRange = (range: string | null, totalSize: number) => {
  if (!range) return { start: 0, end: totalSize - 1, explicit: false };
  const match = range.match(/^bytes=(\d*)-(\d*)$/);
  if (!match || (!match[1] && !match[2])) return null;

  if (!match[1]) {
    const suffixLength = Number(match[2]);
    if (!Number.isFinite(suffixLength) || suffixLength <= 0) return null;
    const cappedSuffixLength = Math.min(suffixLength, MAX_RESPONSE_BYTES);
    return {
      start: Math.max(totalSize - cappedSuffixLength, 0),
      end: totalSize - 1,
      explicit: true,
    };
  }

  const start = Number(match[1]);
  const end = match[2] ? Number(match[2]) : totalSize - 1;
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) return null;
  return { start, end: Math.min(end, totalSize - 1), explicit: true };
};

const handleVideoRequest = async (request: Request, params: { id: string }) => {
        const isHead = request.method === "HEAD";
        // Auth via ?t=
        const url = new URL(request.url);
        const token = url.searchParams.get("t");
        if (!token) return withCors(new Response("Unauthorized", { status: 401 }));
        const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
        if (userErr || !userData?.user) return withCors(new Response("Unauthorized", { status: 401 }));

        const { data: ban } = await supabaseAdmin
          .from("banned_users").select("user_id").eq("user_id", userData.user.id).maybeSingle();
        if (ban) return withCors(new Response("Forbidden", { status: 403 }));

        const { data: movie, error: movieError } = await supabaseAdmin
          .from("movies").select("video_url").eq("id", params.id).maybeSingle();
        if (movieError || !movie?.video_url) return withCors(new Response("Not found", { status: 404 }));

        if (!movie.video_url.startsWith("chunked://videos/")) return proxyRemoteMedia(request, movie.video_url);

        const manifestPath = movie.video_url.replace("chunked://videos/", "");
        const { data: manifestFile, error: manifestError } = await supabaseAdmin.storage
          .from("videos").download(manifestPath);
        if (manifestError || !manifestFile) return withCors(new Response("Video manifest not found", { status: 404 }));

        const manifest = JSON.parse(await manifestFile.text()) as Manifest;
        const chunks = manifest.chunks ?? [];
        const totalSize = manifest.fileSize ?? chunks.reduce((sum, c) => sum + c.size, 0);
        if (!chunks.length || totalSize <= 0) return withCors(new Response("Video chunks not found", { status: 404 }));

        const contentType = guessContentType(manifest);
        const rangeHeader = request.headers.get("range");
        const parsedRange = parseRange(rangeHeader, totalSize);
        if (!parsedRange) {
          return withCors(new Response(null, { status: 416, headers: { "Content-Range": `bytes */${totalSize}` } }));
        }
        let { start, end, explicit } = parsedRange;
        if (start < 0 || start >= totalSize) {
          return withCors(new Response(null, { status: 416, headers: { "Content-Range": `bytes */${totalSize}` } }));
        }
        end = Math.min(end, start + MAX_RESPONSE_BYTES - 1, totalSize - 1);
        const isPartial = explicit || end < totalSize - 1 || start > 0;

        // Précalcule les tranches de chunks à téléverser, ne stocke rien en mémoire.
        type Slice = { path: string; rangeStart: number; rangeEnd: number };
        const slices: Slice[] = [];
        let offset = 0;
        for (const chunk of chunks) {
          const chunkStart = offset;
          const chunkEnd = offset + chunk.size - 1;
          offset += chunk.size;
          if (chunkEnd < start) continue;
          if (chunkStart > end) break;
          const rs = Math.max(0, start - chunkStart);
          const re = Math.min(chunk.size - 1, end - chunkStart);
          slices.push({ path: chunk.path, rangeStart: rs, rangeEnd: re });
        }

        // Stream : pour chaque slice, signed URL + fetch Range partiel sur le storage.
        // Aucun gros buffer dans le Worker, et la réponse commence à couler immédiatement.
        const stream = new ReadableStream<Uint8Array>({
          async pull(controller) {
            try {
              for (const s of slices) {
                const { data: signed, error: signErr } = await supabaseAdmin.storage
                  .from("videos").createSignedUrl(s.path, 60);
                if (signErr || !signed?.signedUrl) throw new Error("signed url failed");
                const resp = await fetch(signed.signedUrl, {
                  headers: { Range: `bytes=${s.rangeStart}-${s.rangeEnd}` },
                });
                if (!resp.ok && resp.status !== 206) throw new Error(`chunk fetch ${resp.status}`);
                const reader = resp.body?.getReader();
                if (!reader) throw new Error("no body");
                while (true) {
                  const { done, value } = await reader.read();
                  if (done) break;
                  if (value) controller.enqueue(value);
                }
              }
              controller.close();
            } catch (e) {
              controller.error(e);
            }
          },
        });

        const headers: Record<string, string> = {
          "Content-Type": contentType,
          "Accept-Ranges": "bytes",
          "Content-Length": String(end - start + 1),
          "Cache-Control": "private, no-store",
          "Content-Disposition": `inline; filename="${(manifest.fileName || "video.mp4").replace(/"/g, "")}"`,
          "X-Content-Type-Options": "nosniff",
        };
        if (isPartial) headers["Content-Range"] = `bytes ${start}-${end}/${totalSize}`;
        return withCors(new Response(isHead ? null : stream, { status: isPartial ? 206 : 200, headers }));
};

export const Route = createFileRoute("/api/public/video/$id")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS_HEADERS }),
      HEAD: async ({ request, params }) => handleVideoRequest(request, params),
      GET: async ({ request, params }) => handleVideoRequest(request, params),
    },
  },
});
