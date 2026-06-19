
-- 1. Fix mutable search_path on email queue functions
CREATE OR REPLACE FUNCTION public.enqueue_email(queue_name text, payload jsonb)
 RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pgmq
AS $function$
BEGIN
  RETURN pgmq.send(queue_name, payload);
EXCEPTION WHEN undefined_table THEN
  PERFORM pgmq.create(queue_name);
  RETURN pgmq.send(queue_name, payload);
END;
$function$;

CREATE OR REPLACE FUNCTION public.delete_email(queue_name text, message_id bigint)
 RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pgmq
AS $function$
BEGIN
  RETURN pgmq.delete(queue_name, message_id);
EXCEPTION WHEN undefined_table THEN
  RETURN FALSE;
END;
$function$;

CREATE OR REPLACE FUNCTION public.read_email_batch(queue_name text, batch_size integer, vt integer)
 RETURNS TABLE(msg_id bigint, read_ct integer, message jsonb)
 LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pgmq
AS $function$
BEGIN
  RETURN QUERY SELECT r.msg_id, r.read_ct, r.message FROM pgmq.read(queue_name, vt, batch_size) r;
EXCEPTION WHEN undefined_table THEN
  PERFORM pgmq.create(queue_name);
  RETURN;
END;
$function$;

CREATE OR REPLACE FUNCTION public.move_to_dlq(source_queue text, dlq_name text, message_id bigint, payload jsonb)
 RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pgmq
AS $function$
DECLARE new_id BIGINT;
BEGIN
  SELECT pgmq.send(dlq_name, payload) INTO new_id;
  PERFORM pgmq.delete(source_queue, message_id);
  RETURN new_id;
EXCEPTION WHEN undefined_table THEN
  BEGIN PERFORM pgmq.create(dlq_name); EXCEPTION WHEN OTHERS THEN NULL; END;
  SELECT pgmq.send(dlq_name, payload) INTO new_id;
  BEGIN PERFORM pgmq.delete(source_queue, message_id); EXCEPTION WHEN undefined_table THEN NULL; END;
  RETURN new_id;
END;
$function$;

-- 2. Revoke EXECUTE from anon/authenticated on privileged SECURITY DEFINER functions
REVOKE EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.delete_email(text, bigint) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.read_email_batch(text, integer, integer) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.award_xp(uuid, integer) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.trg_notify_comment() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.trg_notify_new_movie() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.trg_xp_comment() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.trg_xp_rating() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.trg_xp_watch() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.request_stats_last_hour() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.ddos_suspect_ips(integer, integer) FROM anon, authenticated;

-- 3. Remove self-grant of badges. Only triggers (SECURITY DEFINER) and service_role may insert.
DROP POLICY IF EXISTS "badges owner insert" ON public.user_badges;

-- 4. Harden increment_movie_view: require an existing watch_history row for caller
CREATE OR REPLACE FUNCTION public.increment_movie_view(_movie_id uuid)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Auth required';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.watch_history
    WHERE user_id = auth.uid() AND movie_id = _movie_id
  ) THEN
    RAISE EXCEPTION 'No watch session';
  END IF;
  UPDATE public.movies SET views_count = views_count + 1 WHERE id = _movie_id;
END;
$function$;

-- 5. Restrict realtime broadcast/presence subscriptions: users may only subscribe to their own user-scoped topics
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'realtime' AND tablename = 'messages') THEN
    EXECUTE 'ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY';
    EXECUTE 'DROP POLICY IF EXISTS "user_owned_topics" ON realtime.messages';
    EXECUTE $p$
      CREATE POLICY "user_owned_topics" ON realtime.messages
      FOR SELECT TO authenticated
      USING (
        -- Allow only topics that start with the user's own uid, or are public chat rooms
        (realtime.topic() LIKE 'user:' || auth.uid()::text || ':%')
        OR (realtime.topic() LIKE 'public:%')
      )
    $p$;
  END IF;
END$$;
