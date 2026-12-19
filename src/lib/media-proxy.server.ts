const MAX_RESPONSE_BYTES = 12 * 1024 * 1024;

export const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Range, Content-Type, Authorization, X-Requested-With, Accept, Origin",
  "Access-Control-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges, Content-Type",
  "Access-Control-Max-Age": "86400",
};

export const withCors = (response: Response) => {
  const headers = new Headers(response.headers);
  Object.entries(CORS_HEADERS).forEach(([key, value]) => headers.set(key, value));
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
};

const guessRemoteContentType = (videoUrl: string, upstreamType: string | null) => {
  if (upstreamType && upstreamType !== "application/octet-stream") return upstreamType;
  const pathname = new URL(videoUrl).pathname.toLowerCase();
  if (pathname.endsWith(".m3u8")) return "application/vnd.apple.mpegurl";
  if (pathname.endsWith(".ts")) return "video/mp2t";
  if (pathname.endsWith(".mkv")) return "video/x-matroska";
  if (pathname.endsWith(".webm")) return "video/webm";
  if (pathname.endsWith(".mov")) return "video/quicktime";
  return "video/mp4";
};

const cappedRange = (rangeHeader: string | null) => {
  const fallback = `bytes=0-${MAX_RESPONSE_BYTES - 1}`;
  if (!rangeHeader) return fallback;
  const match = rangeHeader.match(/^bytes=(\d*)-(\d*)$/);
  if (!match) return fallback;
  if (!match[1]) return rangeHeader;
  const start = Number(match[1]);
  if (!Number.isFinite(start) || start < 0) return fallback;
  const requestedEnd = match[2] ? Number(match[2]) : start + MAX_RESPONSE_BYTES - 1;
  const end = Math.min(requestedEnd, start + MAX_RESPONSE_BYTES - 1);
  return `bytes=${start}-${end}`;
};

const isAllowedIptvTarget = (target: URL) => {
  const iptvUrl = process.env.IPTV_URL;
  const username = process.env.IPTV_USERNAME;
  const password = process.env.IPTV_PASSWORD;
  if (username && password && target.pathname.includes(`/${username}/${password}/`)) return true;
  if (!iptvUrl) return false;
  const allowed = new URL(iptvUrl);
  return ["http:", "https:"].includes(target.protocol) && target.hostname === allowed.hostname;
};

const proxyPath = (rawUrl: string) => `/api/public/video-proxy?u=${encodeURIComponent(rawUrl)}`;

const rewritePlaylist = (body: string, target: URL) => {
  return body
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith("#")) {
        return line.replace(/URI="([^"]+)"/g, (_match, uri: string) => {
          const absolute = new URL(uri, target).toString();
          return `URI="${proxyPath(absolute)}"`;
        });
      }
      const absolute = new URL(trimmed, target).toString();
      return proxyPath(absolute);
    })
    .join("\n");
};

export const proxyRemoteMedia = async (request: Request, rawUrl: string, options: { restrictToIptvHost?: boolean } = {}) => {
  let target: URL;
  try {
    target = new URL(rawUrl);
  } catch {
    return withCors(new Response("URL vidéo invalide", { status: 400 }));
  }

  if (!["http:", "https:"].includes(target.protocol)) {
    return withCors(new Response("URL vidéo invalide", { status: 400 }));
  }
  if (options.restrictToIptvHost && !isAllowedIptvTarget(target)) {
    return withCors(new Response("Forbidden", { status: 403 }));
  }

  const isPlaylist = target.pathname.toLowerCase().endsWith(".m3u8");
  const isHead = request.method === "HEAD";
  const headers: Record<string, string> = {
    "User-Agent": "Mozilla/5.0",
    Accept: isPlaylist ? "application/vnd.apple.mpegurl,*/*" : "video/*,*/*;q=0.8",
  };
  if (!isPlaylist) headers.Range = cappedRange(request.headers.get("range"));

  const upstream = await fetch(target, { headers, redirect: "follow" });
  if (!upstream.ok && upstream.status !== 206) {
    return withCors(new Response("Source vidéo indisponible", { status: upstream.status || 502 }));
  }

  if (isPlaylist) {
    const body = await upstream.text();
    return withCors(new Response(rewritePlaylist(body, target), {
      headers: { "Content-Type": "application/vnd.apple.mpegurl", "Cache-Control": "private, no-store" },
    }));
  }

  const outHeaders: Record<string, string> = {
    "Content-Type": guessRemoteContentType(target.toString(), upstream.headers.get("content-type")),
    "Accept-Ranges": upstream.headers.get("accept-ranges") || "bytes",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  const length = upstream.headers.get("content-length");
  const contentRange = upstream.headers.get("content-range");
  if (length) outHeaders["Content-Length"] = length;
  if (contentRange) outHeaders["Content-Range"] = contentRange;

  return withCors(new Response(isHead ? null : upstream.body, {
    status: upstream.status === 206 || contentRange ? 206 : 200,
    headers: outHeaders,
  }));
};