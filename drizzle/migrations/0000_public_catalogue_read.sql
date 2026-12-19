REVOKE SELECT ON public.movies FROM anon;
GRANT SELECT (id, title, poster_url, release_year, category_id, description, duration_minutes, created_at) ON public.movies TO anon;

CREATE POLICY "Public catalogue can read film cards"
  ON public.movies FOR SELECT TO anon USING (true);

CREATE INDEX IF NOT EXISTS movies_release_year_id_idx ON public.movies (release_year DESC NULLS LAST, id);
CREATE INDEX IF NOT EXISTS movies_category_id_idx ON public.movies (category_id);