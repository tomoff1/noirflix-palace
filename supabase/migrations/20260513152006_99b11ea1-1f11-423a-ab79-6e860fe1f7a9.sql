
-- Watchlists
CREATE TABLE public.watchlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  emoji text DEFAULT '⭐',
  is_public boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.watchlists ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wl owner all" ON public.watchlists FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "wl public read" ON public.watchlists FOR SELECT TO authenticated USING (is_public = true);

CREATE TABLE public.watchlist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  watchlist_id uuid NOT NULL REFERENCES public.watchlists(id) ON DELETE CASCADE,
  movie_id uuid NOT NULL,
  added_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(watchlist_id, movie_id)
);
ALTER TABLE public.watchlist_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wli owner all" ON public.watchlist_items FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.watchlists w WHERE w.id = watchlist_id AND w.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.watchlists w WHERE w.id = watchlist_id AND w.user_id = auth.uid()));
CREATE POLICY "wli public read" ON public.watchlist_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.watchlists w WHERE w.id = watchlist_id AND w.is_public = true));

-- XP / Niveaux
CREATE TABLE public.user_xp (
  user_id uuid PRIMARY KEY,
  xp integer NOT NULL DEFAULT 0,
  level integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.user_xp ENABLE ROW LEVEL SECURITY;
CREATE POLICY "xp read all auth" ON public.user_xp FOR SELECT TO authenticated USING (true);
CREATE POLICY "xp owner write" ON public.user_xp FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Badges
CREATE TABLE public.user_badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  badge_code text NOT NULL,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, badge_code)
);
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "badges read all auth" ON public.user_badges FOR SELECT TO authenticated USING (true);
CREATE POLICY "badges owner insert" ON public.user_badges FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Notifications utilisateur
CREATE TABLE public.user_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  body text,
  link text,
  kind text NOT NULL DEFAULT 'info',
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.user_notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "un owner select" ON public.user_notifications FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "un owner update" ON public.user_notifications FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "un owner delete" ON public.user_notifications FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "un admin insert" ON public.user_notifications FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE INDEX idx_un_user_read ON public.user_notifications(user_id, read, created_at DESC);

-- Trailer YouTube
ALTER TABLE public.movies ADD COLUMN IF NOT EXISTS trailer_youtube_id text;

-- Fonction award_xp
CREATE OR REPLACE FUNCTION public.award_xp(_user_id uuid, _delta integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_xp integer;
  new_level integer;
  comment_count integer;
  watch_count integer;
  signup_rank integer;
BEGIN
  INSERT INTO public.user_xp (user_id, xp, level)
  VALUES (_user_id, GREATEST(_delta, 0), 1)
  ON CONFLICT (user_id) DO UPDATE
    SET xp = public.user_xp.xp + _delta,
        updated_at = now()
  RETURNING xp INTO new_xp;

  -- Niveau = floor(sqrt(xp/50)) + 1
  new_level := GREATEST(1, FLOOR(SQRT(GREATEST(new_xp,0)::numeric / 50))::int + 1);
  UPDATE public.user_xp SET level = new_level WHERE user_id = _user_id;

  -- Badges auto
  SELECT count(*) INTO watch_count FROM watch_history WHERE user_id = _user_id;
  IF watch_count >= 10 THEN
    INSERT INTO user_badges (user_id, badge_code) VALUES (_user_id, 'cinephile') ON CONFLICT DO NOTHING;
  END IF;
  IF watch_count >= 50 THEN
    INSERT INTO user_badges (user_id, badge_code) VALUES (_user_id, 'marathon') ON CONFLICT DO NOTHING;
  END IF;

  SELECT count(*) INTO comment_count FROM movie_comments WHERE user_id = _user_id;
  IF comment_count >= 20 THEN
    INSERT INTO user_badges (user_id, badge_code) VALUES (_user_id, 'critique') ON CONFLICT DO NOTHING;
  END IF;

  IF new_level >= 5 THEN
    INSERT INTO user_badges (user_id, badge_code) VALUES (_user_id, 'level_5') ON CONFLICT DO NOTHING;
  END IF;
  IF new_level >= 10 THEN
    INSERT INTO user_badges (user_id, badge_code) VALUES (_user_id, 'level_10') ON CONFLICT DO NOTHING;
  END IF;

  -- Pionnier (top 10 inscrits)
  SELECT count(*) INTO signup_rank FROM profiles WHERE created_at <= (SELECT created_at FROM profiles WHERE id = _user_id);
  IF signup_rank > 0 AND signup_rank <= 10 THEN
    INSERT INTO user_badges (user_id, badge_code) VALUES (_user_id, 'pionnier') ON CONFLICT DO NOTHING;
  END IF;
END;
$$;

-- Triggers XP
CREATE OR REPLACE FUNCTION public.trg_xp_comment() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM award_xp(NEW.user_id, 2); RETURN NEW; END $$;
CREATE TRIGGER xp_on_comment AFTER INSERT ON public.movie_comments
FOR EACH ROW EXECUTE FUNCTION trg_xp_comment();

CREATE OR REPLACE FUNCTION public.trg_xp_rating() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM award_xp(NEW.user_id, 1); RETURN NEW; END $$;
CREATE TRIGGER xp_on_rating AFTER INSERT ON public.movie_ratings
FOR EACH ROW EXECUTE FUNCTION trg_xp_rating();

CREATE OR REPLACE FUNCTION public.trg_xp_watch() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM award_xp(NEW.user_id, 5);
  ELSIF NEW.completed = true AND (OLD.completed IS DISTINCT FROM true) THEN
    PERFORM award_xp(NEW.user_id, 20);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER xp_on_watch AFTER INSERT OR UPDATE ON public.watch_history
FOR EACH ROW EXECUTE FUNCTION trg_xp_watch();

-- Notif quand nouveau film + broadcast admin
CREATE OR REPLACE FUNCTION public.broadcast_notification(_title text, _body text, _link text DEFAULT NULL, _kind text DEFAULT 'info')
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  IF NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Admin requis';
  END IF;
  INSERT INTO user_notifications (user_id, title, body, link, kind)
  SELECT id, _title, _body, _link, _kind FROM profiles;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;

CREATE OR REPLACE FUNCTION public.trg_notify_new_movie() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO user_notifications (user_id, title, body, link, kind)
  SELECT id, '🎬 Nouveau film', NEW.title || ' est disponible', '/movie/' || NEW.id, 'new_movie'
  FROM profiles;
  RETURN NEW;
END $$;
CREATE TRIGGER notify_on_new_movie AFTER INSERT ON public.movies
FOR EACH ROW EXECUTE FUNCTION trg_notify_new_movie();

-- Notif sur reply à commentaire (notif au propriétaire du film)
CREATE OR REPLACE FUNCTION public.trg_notify_comment() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE other_user uuid; movie_title text;
BEGIN
  SELECT title INTO movie_title FROM movies WHERE id = NEW.movie_id;
  -- Notifier les autres utilisateurs ayant commenté ce film (max 20)
  FOR other_user IN
    SELECT DISTINCT user_id FROM movie_comments
    WHERE movie_id = NEW.movie_id AND user_id <> NEW.user_id
    LIMIT 20
  LOOP
    INSERT INTO user_notifications (user_id, title, body, link, kind)
    VALUES (other_user, '💬 Nouveau commentaire', 'Quelqu''un a commenté ' || movie_title, '/movie/' || NEW.movie_id, 'comment');
  END LOOP;
  RETURN NEW;
END $$;
CREATE TRIGGER notify_on_comment AFTER INSERT ON public.movie_comments
FOR EACH ROW EXECUTE FUNCTION trg_notify_comment();

-- Realtime pour notifs
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_notifications;
