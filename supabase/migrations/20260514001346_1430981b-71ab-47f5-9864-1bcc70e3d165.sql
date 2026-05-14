
-- Add iptv dedup column on movies
ALTER TABLE public.movies ADD COLUMN IF NOT EXISTS iptv_stream_id bigint UNIQUE;

-- SERIES
CREATE TABLE IF NOT EXISTS public.series (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  iptv_series_id bigint UNIQUE,
  title text NOT NULL,
  cover_url text,
  backdrop_url text,
  plot text,
  genre text,
  release_year int,
  rating numeric,
  category text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.series ENABLE ROW LEVEL SECURITY;
CREATE POLICY "series view auth" ON public.series FOR SELECT TO authenticated USING (true);
CREATE POLICY "series admin all" ON public.series FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));

-- EPISODES
CREATE TABLE IF NOT EXISTS public.series_episodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  series_id uuid NOT NULL REFERENCES public.series(id) ON DELETE CASCADE,
  iptv_episode_id bigint UNIQUE,
  season int NOT NULL DEFAULT 1,
  episode int NOT NULL DEFAULT 1,
  title text,
  plot text,
  duration_minutes int,
  video_url text NOT NULL,
  thumbnail_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_episodes_series ON public.series_episodes(series_id, season, episode);
ALTER TABLE public.series_episodes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ep view auth" ON public.series_episodes FOR SELECT TO authenticated USING (true);
CREATE POLICY "ep admin all" ON public.series_episodes FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));

-- LIVE
CREATE TABLE IF NOT EXISTS public.live_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  iptv_stream_id bigint UNIQUE,
  name text NOT NULL,
  logo_url text,
  stream_url text NOT NULL,
  category text,
  epg_channel_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_live_category ON public.live_channels(category);
ALTER TABLE public.live_channels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "live view auth" ON public.live_channels FOR SELECT TO authenticated USING (true);
CREATE POLICY "live admin all" ON public.live_channels FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));

-- IMPORT LOGS
CREATE TABLE IF NOT EXISTS public.iptv_imports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  status text NOT NULL DEFAULT 'running',
  movies_added int NOT NULL DEFAULT 0,
  series_added int NOT NULL DEFAULT 0,
  episodes_added int NOT NULL DEFAULT 0,
  live_added int NOT NULL DEFAULT 0,
  error text,
  triggered_by uuid
);
ALTER TABLE public.iptv_imports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "imports admin read" ON public.iptv_imports FOR SELECT TO authenticated
  USING (has_role(auth.uid(),'admin'::app_role));
