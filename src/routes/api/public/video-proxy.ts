import { createFileRoute } from "@tanstack/react-router";
import { CORS_HEADERS, proxyRemoteMedia, withCors } from "@/lib/media-proxy.server";

export const Route = createFileRoute("/api/public/video-proxy")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS_HEADERS }),
      HEAD: async ({ request }) => {
        const url = new URL(request.url);
        const rawUrl = url.searchParams.get("u");
        if (!rawUrl) return withCors(new Response(null, { status: 400 }));
        try {
          return await proxyRemoteMedia(request, rawUrl, { restrictToIptvHost: false });
        } catch {
          return withCors(new Response(null, { status: 502 }));
        }
      },
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const rawUrl = url.searchParams.get("u");
        if (!rawUrl) return withCors(new Response("Missing URL", { status: 400 }));
        try {
          return await proxyRemoteMedia(request, rawUrl, { restrictToIptvHost: false });
        } catch {
          return withCors(new Response("Proxy vidéo indisponible", { status: 502 }));
        }
      },
    },
  },
});