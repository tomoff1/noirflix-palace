import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const Route = createFileRoute("/api/public/log-login")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json().catch(() => ({}));
          const email = typeof body?.email === "string" ? body.email.slice(0, 320).toLowerCase() : "";
          const success = !!body?.success;
          if (!email) return new Response("ok");
          const ip =
            request.headers.get("cf-connecting-ip") ||
            request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
            null;
          const ua = request.headers.get("user-agent")?.slice(0, 300) || null;
          await supabaseAdmin.from("login_attempts").insert({
            email,
            success,
            ip_address: ip,
            user_agent: ua,
          });
        } catch {
          // never break login
        }
        return new Response("ok");
      },
    },
  },
});
