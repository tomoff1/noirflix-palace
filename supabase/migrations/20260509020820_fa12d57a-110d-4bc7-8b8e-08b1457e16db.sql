
-- Ratings table (1-5 stars)
CREATE TABLE public.movie_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  movie_id uuid NOT NULL,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, movie_id)
);
ALTER TABLE public.movie_ratings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Ratings viewable by all auth" ON public.movie_ratings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users manage own ratings" ON public.movie_ratings FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins manage ratings" ON public.movie_ratings FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE INDEX idx_ratings_movie ON public.movie_ratings(movie_id);

-- Comments table
CREATE TABLE public.movie_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  movie_id uuid NOT NULL,
  content text NOT NULL CHECK (length(content) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.movie_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Comments viewable by all auth" ON public.movie_comments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users insert own comments" ON public.movie_comments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own comments" ON public.movie_comments FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins manage comments" ON public.movie_comments FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE INDEX idx_comments_movie ON public.movie_comments(movie_id, created_at DESC);

-- Banned users
CREATE TABLE public.banned_users (
  user_id uuid PRIMARY KEY,
  reason text,
  banned_at timestamptz NOT NULL DEFAULT now(),
  banned_by uuid NOT NULL
);
ALTER TABLE public.banned_users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage bans" ON public.banned_users FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Aggregate stats function
CREATE OR REPLACE FUNCTION public.admin_dashboard_stats()
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE result jsonb;
BEGIN
  IF NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Admin requis';
  END IF;
  SELECT jsonb_build_object(
    'total_movies', (SELECT count(*) FROM movies),
    'total_users', (SELECT count(*) FROM profiles),
    'total_views', (SELECT COALESCE(sum(views_count),0) FROM movies),
    'total_ratings', (SELECT count(*) FROM movie_ratings),
    'total_comments', (SELECT count(*) FROM movie_comments),
    'top_movies', (SELECT jsonb_agg(t) FROM (SELECT id, title, views_count, poster_url FROM movies ORDER BY views_count DESC LIMIT 10) t),
    'recent_signups', (SELECT jsonb_agg(t) FROM (SELECT id, display_name, created_at FROM profiles ORDER BY created_at DESC LIMIT 10) t),
    'signups_per_day', (SELECT jsonb_agg(t) FROM (SELECT date_trunc('day', created_at)::date AS day, count(*)::int AS n FROM profiles WHERE created_at > now() - interval '30 days' GROUP BY 1 ORDER BY 1) t)
  ) INTO result;
  RETURN result;
END;
$$;

-- Movie rating aggregate
CREATE OR REPLACE FUNCTION public.movie_rating_avg(_movie_id uuid)
RETURNS TABLE(avg_rating numeric, count bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT ROUND(AVG(rating)::numeric, 1), COUNT(*) FROM movie_ratings WHERE movie_id = _movie_id;
$$;

-- List users for admin (with email from auth)
CREATE OR REPLACE FUNCTION public.admin_list_users()
RETURNS TABLE(id uuid, display_name text, avatar_url text, created_at timestamptz, email text, is_admin boolean, is_banned boolean, watch_count bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Admin requis';
  END IF;
  RETURN QUERY
    SELECT p.id, p.display_name, p.avatar_url, p.created_at,
      u.email::text,
      EXISTS(SELECT 1 FROM user_roles ur WHERE ur.user_id = p.id AND ur.role = 'admin'),
      EXISTS(SELECT 1 FROM banned_users b WHERE b.user_id = p.id),
      (SELECT count(*) FROM watch_history wh WHERE wh.user_id = p.id)
    FROM profiles p
    LEFT JOIN auth.users u ON u.id = p.id
    ORDER BY p.created_at DESC
    LIMIT 200;
END;
$$;
