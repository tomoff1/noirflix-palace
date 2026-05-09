
-- DOWNLOADS
CREATE TABLE public.downloads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  file_url TEXT NOT NULL,
  platform TEXT NOT NULL DEFAULT 'pc',
  category TEXT NOT NULL DEFAULT 'outil',
  version TEXT,
  size_mb NUMERIC,
  downloads_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.downloads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "downloads view auth" ON public.downloads FOR SELECT TO authenticated USING (true);
CREATE POLICY "downloads admin all" ON public.downloads FOR ALL TO authenticated USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.increment_download(_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$
  UPDATE public.downloads SET downloads_count = downloads_count + 1 WHERE id = _id;
$$;

-- VOTES
CREATE TABLE public.download_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  download_id UUID NOT NULL REFERENCES public.downloads(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  value SMALLINT NOT NULL CHECK (value IN (-1,1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(download_id, user_id)
);
ALTER TABLE public.download_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "votes view auth" ON public.download_votes FOR SELECT TO authenticated USING (true);
CREATE POLICY "votes own all" ON public.download_votes FOR ALL TO authenticated USING (auth.uid()=user_id) WITH CHECK (auth.uid()=user_id);

-- FILM REQUESTS
CREATE TABLE public.film_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  year INTEGER,
  note TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.film_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "requests own select" ON public.film_requests FOR SELECT TO authenticated USING (auth.uid()=user_id OR has_role(auth.uid(),'admin'));
CREATE POLICY "requests own insert" ON public.film_requests FOR INSERT TO authenticated WITH CHECK (auth.uid()=user_id);
CREATE POLICY "requests admin update" ON public.film_requests FOR UPDATE TO authenticated USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));
CREATE POLICY "requests admin delete" ON public.film_requests FOR DELETE TO authenticated USING (has_role(auth.uid(),'admin'));

-- NOTIFICATIONS
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notif view auth" ON public.notifications FOR SELECT TO authenticated USING (true);
CREATE POLICY "notif admin all" ON public.notifications FOR ALL TO authenticated USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

-- CHAT
CREATE TABLE public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  content TEXT NOT NULL CHECK (length(content) BETWEEN 1 AND 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "chat view auth" ON public.chat_messages FOR SELECT TO authenticated USING (true);
CREATE POLICY "chat insert own" ON public.chat_messages FOR INSERT TO authenticated WITH CHECK (auth.uid()=user_id);
CREATE POLICY "chat delete own or admin" ON public.chat_messages FOR DELETE TO authenticated USING (auth.uid()=user_id OR has_role(auth.uid(),'admin'));
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
ALTER TABLE public.chat_messages REPLICA IDENTITY FULL;
