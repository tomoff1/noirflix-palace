-- 1. push_subscriptions table
CREATE TABLE public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_subscriptions TO authenticated;
GRANT ALL ON public.push_subscriptions TO service_role;

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "push subs own select" ON public.push_subscriptions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "push subs own insert" ON public.push_subscriptions
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "push subs own update" ON public.push_subscriptions
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "push subs own delete" ON public.push_subscriptions
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_push_subscriptions_user_id ON public.push_subscriptions(user_id);

-- 2. Trigger on user_notifications -> call webhook
CREATE OR REPLACE FUNCTION public.trg_dispatch_push()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  webhook_url text := 'https://noirflix-palace.lovable.app/api/public/push/dispatch';
  body jsonb;
BEGIN
  body := jsonb_build_object(
    'notification_id', NEW.id,
    'user_id', NEW.user_id,
    'title', NEW.title,
    'body', NEW.body,
    'link', NEW.link,
    'kind', NEW.kind
  );
  BEGIN
    PERFORM net.http_post(
      url := webhook_url,
      body := body,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-push-secret', coalesce(current_setting('app.push_secret', true), '')
      )
    );
  EXCEPTION WHEN OTHERS THEN
    -- ne pas bloquer l'insert si le webhook échoue
    NULL;
  END;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.trg_dispatch_push() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS user_notifications_dispatch_push ON public.user_notifications;
CREATE TRIGGER user_notifications_dispatch_push
AFTER INSERT ON public.user_notifications
FOR EACH ROW EXECUTE FUNCTION public.trg_dispatch_push();