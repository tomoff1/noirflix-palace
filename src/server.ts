import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => ((m as { default?: ServerEntry }).default ?? (m as unknown as ServerEntry)),
    );
  }
  return serverEntryPromise;
}

function brandedErrorResponse(): Response {
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isCatastrophicSsrErrorBody(body: string, responseStatus: number): boolean {
  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return false;
  }

  if (!payload || Array.isArray(payload) || typeof payload !== "object") {
    return false;
  }

  const fields = payload as Record<string, unknown>;
  const expectedKeys = new Set(["message", "status", "unhandled"]);
  if (!Object.keys(fields).every((key) => expectedKeys.has(key))) {
    return false;
  }

  return (
    fields.unhandled === true &&
    fields.message === "HTTPError" &&
    (fields.status === undefined || fields.status === responseStatus)
  );
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isCatastrophicSsrErrorBody(body, response.status)) {
    return response;
  }

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return brandedErrorResponse();
}

// Content Security Policy — restrictive but compatible with Supabase, Lovable preview, YouTube embeds, fonts
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.lovable.app https://*.lovable.dev https://*.supabase.co https://www.youtube.com https://www.gstatic.com https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "connect-src 'self' https: wss:",
  "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://challenges.cloudflare.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

function applySecurityHeaders(response: Response, isHtml: boolean): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Frame-Options", "DENY");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()");
  headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
  headers.set("X-XSS-Protection", "0");
  if (isHtml) headers.set("Content-Security-Policy", CSP);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      // Force HTTPS (Cloudflare sets x-forwarded-proto; fallback to URL protocol)
      const url = new URL(request.url);
      const proto = request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
      const isLocal = url.hostname === "localhost" || url.hostname === "127.0.0.1";
      if (!isLocal && proto !== "https") {
        url.protocol = "https:";
        return Response.redirect(url.toString(), 301);
      }

      const handler = await getServerEntry();
      const rawResponse = await handler.fetch(request, env, ctx);

      // Log HTTP request for DDoS / security analysis
      try {
        const path = url.pathname;
        if (!path.match(/\.(css|js|svg|png|jpg|jpeg|gif|woff2|ico|json|map|txt|xml|webmanifest)$/)) {
          const ip = request.headers.get("cf-connecting-ip") ||
                     request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
                     null;
          const logPromise = (async () => {
            try {
              await supabaseAdmin.from("request_logs").insert({
                ip_address: ip,
                user_agent: request.headers.get("user-agent")?.slice(0, 300) || null,
                path,
                method: request.method,
                response_status: rawResponse.status,
              });
            } catch {}
          })();

          if (typeof (ctx as any)?.waitUntil === "function") {
            (ctx as any).waitUntil(logPromise);
          }
        }
      } catch {
        // never break the response
      }

      const normalized = await normalizeCatastrophicSsrResponse(rawResponse);
      const ct = normalized.headers.get("content-type") ?? "";
      return applySecurityHeaders(normalized, ct.includes("text/html"));
    } catch (error) {
      console.error(error);
      return applySecurityHeaders(brandedErrorResponse(), true);
    }
  },
};
