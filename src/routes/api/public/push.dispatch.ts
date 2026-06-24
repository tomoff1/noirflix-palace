import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const PayloadSchema = z.object({
  notification_id: z.string().uuid(),
  user_id: z.string().uuid(),
  title: z.string().max(200),
  body: z.string().max(500).nullable().optional(),
  link: z.string().max(500).nullable().optional(),
  kind: z.string().max(50).nullable().optional(),
});

export const Route = createFileRoute("/api/public/push/dispatch")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return new Response("bad json", { status: 400 });
        }
        const parsed = PayloadSchema.safeParse(raw);
        if (!parsed.success) return new Response("invalid payload", { status: 400 });
        const { notification_id, user_id, title, body, link, kind } = parsed.data;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        // Verify notification existence + freshness (anti-replay/spam)
        const { data: notif, error: notifErr } = await supabaseAdmin
          .from("user_notifications")
          .select("id, user_id, created_at")
          .eq("id", notification_id)
          .maybeSingle();
        if (notifErr || !notif || notif.user_id !== user_id) {
          return new Response("not found", { status: 404 });
        }
        const ageMs = Date.now() - new Date(notif.created_at).getTime();
        if (ageMs > 60_000) return new Response("stale", { status: 410 });

        // Load user's push subscriptions
        const { data: subs, error: subsErr } = await supabaseAdmin
          .from("push_subscriptions")
          .select("id, endpoint, p256dh, auth")
          .eq("user_id", user_id);
        if (subsErr) return new Response("subs error", { status: 500 });
        if (!subs || subs.length === 0) return Response.json({ sent: 0 });

        const vapidPublic = process.env.VAPID_PUBLIC_KEY;
        const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
        const vapidSubject = process.env.VAPID_SUBJECT || "mailto:contact@noirflixhub.life";
        if (!vapidPublic || !vapidPrivate) {
          return new Response("vapid not configured", { status: 500 });
        }

        const webpush = (await import("web-push")).default;
        webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);

        const payload = JSON.stringify({
          title,
          body: body ?? "",
          link: link ?? "/",
          kind: kind ?? "info",
          icon: "/favicon.svg",
          tag: `${kind ?? "info"}-${notification_id}`,
        });

        let sent = 0;
        const expired: string[] = [];
        await Promise.all(
          subs.map(async (s) => {
            try {
              await webpush.sendNotification(
                { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
                payload,
                { TTL: 60 },
              );
              sent++;
            } catch (err: any) {
              const status = err?.statusCode;
              if (status === 404 || status === 410) expired.push(s.id);
            }
          }),
        );

        if (expired.length > 0) {
          await supabaseAdmin.from("push_subscriptions").delete().in("id", expired);
        }

        return Response.json({ sent, removed: expired.length });
      },
    },
  },
});
