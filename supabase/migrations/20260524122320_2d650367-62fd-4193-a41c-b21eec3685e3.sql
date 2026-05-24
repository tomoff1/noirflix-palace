ALTER TABLE public.request_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'request_logs' 
    AND policyname = 'Admins can read request_logs'
  ) THEN
    CREATE POLICY "Admins can read request_logs"
    ON public.request_logs
    FOR SELECT
    TO authenticated
    USING (public.has_role(auth.uid(), 'admin'));
  END IF;
END
$$;