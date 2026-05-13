-- 1) Renommage catégories : ajout updated_at
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- 2) Logs admin avec pseudo
CREATE OR REPLACE FUNCTION public.admin_logs_with_names(_limit int DEFAULT 200)
RETURNS TABLE(
  id uuid,
  action text,
  target_type text,
  target_id text,
  details jsonb,
  created_at timestamptz,
  admin_id uuid,
  admin_name text
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Admin requis';
  END IF;
  RETURN QUERY
    SELECT l.id, l.action, l.target_type, l.target_id, l.details, l.created_at,
           l.admin_id, COALESCE(p.display_name, '—')
    FROM public.admin_logs l
    LEFT JOIN public.profiles p ON p.id = l.admin_id
    ORDER BY l.created_at DESC
    LIMIT _limit;
END;
$$;

-- 3) Stats avancées
CREATE OR REPLACE FUNCTION public.admin_advanced_stats()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE result jsonb;
BEGIN
  IF NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Admin requis';
  END IF;
  SELECT jsonb_build_object(
    'views_per_day', (
      SELECT jsonb_agg(t) FROM (
        SELECT date_trunc('day', updated_at)::date AS day, count(*)::int AS n
        FROM watch_history
        WHERE updated_at > now() - interval '30 days'
        GROUP BY 1 ORDER BY 1
      ) t
    ),
    'comments_per_day', (
      SELECT jsonb_agg(t) FROM (
        SELECT date_trunc('day', created_at)::date AS day, count(*)::int AS n
        FROM movie_comments
        WHERE created_at > now() - interval '30 days'
        GROUP BY 1 ORDER BY 1
      ) t
    ),
    'top_users', (
      SELECT jsonb_agg(t) FROM (
        SELECT p.id, p.display_name, p.avatar_url, count(wh.id)::int AS watches
        FROM profiles p
        JOIN watch_history wh ON wh.user_id = p.id
        GROUP BY p.id, p.display_name, p.avatar_url
        ORDER BY watches DESC LIMIT 10
      ) t
    ),
    'movies_per_category', (
      SELECT jsonb_agg(t) FROM (
        SELECT c.name, count(m.id)::int AS n
        FROM categories c
        LEFT JOIN movies m ON m.category_id = c.id
        GROUP BY c.id, c.name
        ORDER BY n DESC
      ) t
    ),
    'unwatched_movies_count', (
      SELECT count(*)::int FROM movies WHERE views_count = 0
    ),
    'active_users_7d', (
      SELECT count(DISTINCT user_id)::int FROM watch_history WHERE updated_at > now() - interval '7 days'
    ),
    'active_users_30d', (
      SELECT count(DISTINCT user_id)::int FROM watch_history WHERE updated_at > now() - interval '30 days'
    ),
    'avg_rating', (
      SELECT COALESCE(ROUND(AVG(rating)::numeric, 2), 0) FROM movie_ratings
    ),
    'banned_count', (
      SELECT count(*)::int FROM banned_users
    )
  ) INTO result;
  RETURN result;
END;
$$;