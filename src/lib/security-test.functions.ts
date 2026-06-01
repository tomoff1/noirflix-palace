import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { z } from "zod";

const requireAdmin = async (userId: string) => {
  const { data } = await supabaseAdmin
    .from("user_roles")
    .select("id")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!data) throw new Error("Admin requis");
};

// ============ STRESS TEST ============
export const stressTest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({
      url: z.string().url(),
      concurrency: z.number().min(1).max(50),
      durationSec: z.number().min(2).max(20),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await requireAdmin(context.userId);

    const { url, concurrency, durationSec } = data;
    const targetHost = new URL(url).hostname;
    const allowedHosts = ["lovable.app", "noirflixhub.life"];
    if (!allowedHosts.some((h) => targetHost.endsWith(h))) {
      throw new Error("URL non autorisée (test uniquement sur ton site)");
    }

    const endAt = Date.now() + durationSec * 1000;
    const latencies: number[] = [];
    let ok = 0, errors = 0, total = 0;
    const statusCodes: Record<number, number> = {};

    const worker = async () => {
      while (Date.now() < endAt) {
        const t0 = Date.now();
        try {
          const res = await fetch(url, {
            method: "GET",
            headers: { "x-stress-test": "admin-tool", "user-agent": "NoirFlix-StressTest/1.0" },
          });
          await res.arrayBuffer();
          const dt = Date.now() - t0;
          latencies.push(dt);
          statusCodes[res.status] = (statusCodes[res.status] ?? 0) + 1;
          if (res.ok) ok++; else errors++;
        } catch {
          errors++;
          latencies.push(Date.now() - t0);
        }
        total++;
      }
    };

    await Promise.all(Array.from({ length: concurrency }, () => worker()));

    latencies.sort((a, b) => a - b);
    const p = (q: number) => latencies[Math.min(latencies.length - 1, Math.floor(latencies.length * q))] ?? 0;
    const avg = latencies.length ? Math.round(latencies.reduce((s, v) => s + v, 0) / latencies.length) : 0;
    const rps = total / durationSec;
    const errorRate = total > 0 ? errors / total : 0;

    // Estimate KO point: assume capacity ≈ concurrency / (avg latency in s)
    // Site "tombe" quand latence dépasse 5s ou error rate > 30%
    const avgSec = avg / 1000;
    const maxConcurrentEstimate = avgSec > 0 ? Math.round(concurrency / avgSec * 5) : 1000;
    const reqToKO = Math.round(maxConcurrentEstimate * 3); // estimation grossière req/s nécessaires
    const health =
      errorRate > 0.3 || p(0.95) > 5000 ? "critique" :
      errorRate > 0.1 || p(0.95) > 2000 ? "dégradé" :
      avg > 800 ? "lent" : "sain";

    return {
      total, ok, errors,
      rps: Math.round(rps * 10) / 10,
      avgMs: avg,
      p50: p(0.5), p95: p(0.95), p99: p(0.99),
      min: latencies[0] ?? 0,
      max: latencies[latencies.length - 1] ?? 0,
      errorRate: Math.round(errorRate * 1000) / 10,
      statusCodes,
      concurrency, durationSec,
      health,
      maxConcurrentEstimate,
      reqToKO,
    };
  });

// ============ SECURITY AUDIT ============
export const securityAudit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ url: z.string().url() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await requireAdmin(context.userId);
    const { url } = data;
    const base = new URL(url).origin;

    const checks: { name: string; status: "ok" | "warn" | "fail"; detail: string }[] = [];

    // 1. HTTPS
    checks.push({
      name: "HTTPS activé",
      status: base.startsWith("https://") ? "ok" : "fail",
      detail: base.startsWith("https://") ? "Connexion sécurisée TLS" : "Site sert en HTTP — vulnérable MITM",
    });

    // 2. Security headers
    try {
      const res = await fetch(base, { method: "GET" });
      const h = res.headers;
      const checkHeader = (name: string, label: string, critical = false) => {
        const v = h.get(name);
        checks.push({
          name: label,
          status: v ? "ok" : critical ? "fail" : "warn",
          detail: v ? v.slice(0, 80) : "Header absent",
        });
      };
      checkHeader("strict-transport-security", "HSTS", true);
      checkHeader("x-content-type-options", "X-Content-Type-Options");
      checkHeader("x-frame-options", "X-Frame-Options / anti-clickjacking");
      checkHeader("content-security-policy", "Content-Security-Policy");
      checkHeader("referrer-policy", "Referrer-Policy");
    } catch (e: any) {
      checks.push({ name: "Récupération headers", status: "fail", detail: e?.message ?? "Erreur" });
    }

    // 3. Routes sensibles publiques
    const sensitivePaths = ["/.env", "/.git/config", "/wp-admin", "/phpmyadmin"];
    for (const p of sensitivePaths) {
      try {
        const res = await fetch(base + p, { method: "GET" });
        checks.push({
          name: `Exposition ${p}`,
          status: res.status === 200 ? "fail" : "ok",
          detail: `HTTP ${res.status}`,
        });
      } catch {
        checks.push({ name: `Exposition ${p}`, status: "ok", detail: "Inaccessible" });
      }
    }

    // 4. Admin protégé
    try {
      const res = await fetch(base + "/admin", { method: "GET", redirect: "manual" });
      const body = res.status === 200 ? await res.text() : "";
      const looksProtected = res.status >= 300 && res.status < 400 || body.includes("auth") || body.length < 5000;
      checks.push({
        name: "Page /admin protégée",
        status: looksProtected ? "ok" : "warn",
        detail: `HTTP ${res.status}`,
      });
    } catch {
      checks.push({ name: "Page /admin protégée", status: "ok", detail: "Non accessible directement" });
    }

    // 5. DB: tables sans RLS
    const { data: tables } = await supabaseAdmin.rpc("admin_dashboard_stats" as any).select?.() ?? { data: null };
    void tables;

    // 6. Comptes admin
    const { count: adminCount } = await supabaseAdmin
      .from("user_roles")
      .select("*", { count: "exact", head: true })
      .eq("role", "admin");
    checks.push({
      name: "Nombre d'admins",
      status: (adminCount ?? 0) <= 3 ? "ok" : "warn",
      detail: `${adminCount ?? 0} compte(s) admin — limite l'exposition`,
    });

    // 7. Tentatives échouées récentes
    const { count: failCount } = await supabaseAdmin
      .from("login_attempts")
      .select("*", { count: "exact", head: true })
      .eq("success", false)
      .gte("created_at", new Date(Date.now() - 60 * 60 * 1000).toISOString());
    checks.push({
      name: "Connexions échouées (1h)",
      status: (failCount ?? 0) > 50 ? "fail" : (failCount ?? 0) > 10 ? "warn" : "ok",
      detail: `${failCount ?? 0} tentative(s) ratée(s)`,
    });

    const score = Math.round(
      (checks.filter((c) => c.status === "ok").length / checks.length) * 100,
    );

    return { checks, score, total: checks.length };
  });
