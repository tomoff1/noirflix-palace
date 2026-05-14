import { createFileRoute } from "@tanstack/react-router";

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

const isAllowedTarget = (target: URL) => {
  const iptvUrl = process.env.IPTV_URL;
  if (!iptvUrl) return false;
  const allowed = new URL(iptvUrl);
  return ["http:", "https:"].includes(target.protocol) && target.hostname === allowed.hostname;
};

const proxyUrl = async (request: Request, rawUrl: string) => {
  const target = new URL(rawUrl);
  if (!isAllowedTarget(target)) return withCors(new Response("Forbidden", { status: 403 }));

  const isPlaylist = target.pathname.toLowerCase().endsWith(".m3u8");
  const isHead = request.method === "HEAD";
  const headers: Record<string, string> = { "User-Agent": "Mozilla/5.0", Accept: "video/*,application/vnd.apple.mpegurl,*/*" };
  const range = request.headers.get("range");
  if (!isPlaylist) headers.Range = range || "bytes=0-1";

  const upstream = await fetch(target, { headers, redirect: "follow" });
  if (!upstream.ok && upstream.status !== 206) return withCors(new Response("Source indisponible", { status: upstream.status || 502 }));

  const upstreamUrl = new URL(upstream.url || target.toString());
  const upstreamContentRange = upstream.headers.get("content-range");
  if (upstreamUrl.hostname !== target.hostname && !upstreamContentRange && !isPlaylist) {
    return withCors(new Response("Redirection IPTV bloquée", { status: 502 }));
  }

  if (isPlaylist) {
    const body = await upstream.text();
    const rewritten = body.replace(/^(?!#)(\S+)$/gm, (line) => {
      const absolute = new URL(line.trim(), target).toString();
      return `/api/public/video-proxy?u=${encodeURIComponent(absolute)}`;
    });
    return withCors(new Response(rewritten, { headers: { "Content-Type": "application/vnd.apple.mpegurl", "Cache-Control": "private, no-store" } }));
  }

  const outHeaders: Record<string, string> = {
    "Content-Type": upstream.headers.get("content-type") || "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  const length = upstream.headers.get("content-length");
  const contentRange = upstream.headers.get("content-range");
  if (length) outHeaders["Content-Length"] = length;
  if (contentRange) outHeaders["Content-Range"] = contentRange;
  return withCors(new Response(isHead ? null : upstream.body, { status: upstream.status === 206 || contentRange ? 206 : 200, headers: outHeaders }));
};

export const Route = createFileRoute("/api/public/video-proxy")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS_HEADERS }),
      HEAD: async ({ request }) => {
        const url = new URL(request.url);
        const rawUrl = url.searchParams.get("u");
        if (!rawUrl) return withCors(new Response(null, { status: 400 }));
        try {
          return await proxyUrl(request, rawUrl);
        } catch {
          return withCors(new Response(null, { status: 502 }));
        }
      },
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const rawUrl = url.searchParams.get("u");
        if (!rawUrl) return withCors(new Response("Missing URL", { status: 400 }));
        try {
          return await proxyUrl(request, rawUrl);
        } catch {
          return withCors(new Response("Proxy vidéo indisponible", { status: 502 }));
        }
      },
    },
  },
});