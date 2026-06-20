
-- 1) Restrict user_xp SELECT to own row
DROP POLICY IF EXISTS "xp read all auth" ON public.user_xp;
CREATE POLICY "xp read own" ON public.user_xp FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- 2) Restrict user_badges SELECT to own row
DROP POLICY IF EXISTS "badges read all auth" ON public.user_badges;
CREATE POLICY "badges read own" ON public.user_badges FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- 3) Tighten profiles SELECT policy roles (column grants already restrict columns; tighten policy too)
DROP POLICY IF EXISTS "Profiles public columns readable" ON public.profiles;
CREATE POLICY "Profiles public columns readable" ON public.profiles FOR SELECT TO anon, authenticated USING (true);

-- 4) Revoke EXECUTE from anon/authenticated on SECURITY DEFINER functions that are trigger-only or internal
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.trg_notify_comment() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.trg_notify_new_movie() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.trg_xp_comment() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.trg_xp_rating() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.trg_xp_watch() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.award_xp(uuid, integer) FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.request_stats_last_hour() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.ddos_suspect_ips(integer, integer) FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.delete_email(text, bigint) FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.read_email_batch(text, integer, integer) FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) FROM anon, authenticated, PUBLIC;
