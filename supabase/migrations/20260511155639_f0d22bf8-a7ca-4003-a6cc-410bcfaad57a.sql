-- Enrich movies with metadata fields
ALTER TABLE public.movies
  ADD COLUMN IF NOT EXISTS original_title text,
  ADD COLUMN IF NOT EXISTS original_language text,
  ADD COLUMN IF NOT EXISTS quality text,
  ADD COLUMN IF NOT EXISTS file_size_gb numeric,
  ADD COLUMN IF NOT EXISTS serial_number bigserial;

-- Cast table for actors / distribution
CREATE TABLE IF NOT EXISTS public.movie_cast (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  movie_id uuid NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  actor_name text NOT NULL,
  role_name text,
  photo_url text,
  position int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_movie_cast_movie ON public.movie_cast(movie_id, position);

ALTER TABLE public.movie_cast ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Cast viewable by authenticated" ON public.movie_cast;
CREATE POLICY "Cast viewable by authenticated"
  ON public.movie_cast FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins manage cast" ON public.movie_cast;
CREATE POLICY "Admins manage cast"
  ON public.movie_cast FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));