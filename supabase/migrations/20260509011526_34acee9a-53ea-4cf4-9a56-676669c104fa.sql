CREATE TABLE public.login_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  success BOOLEAN NOT NULL DEFAULT false,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_login_attempts_email_created ON public.login_attempts(email, created_at DESC);
CREATE INDEX idx_login_attempts_created ON public.login_attempts(created_at DESC);

ALTER TABLE public.login_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view login attempts"
ON public.login_attempts FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE OR REPLACE FUNCTION public.suspicious_login_emails()
RETURNS TABLE(email TEXT, fails BIGINT, last_try TIMESTAMPTZ)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT email, COUNT(*) AS fails, MAX(created_at) AS last_try
  FROM public.login_attempts
  WHERE success = false AND created_at > now() - interval '1 hour'
  GROUP BY email
  HAVING COUNT(*) >= 5
  ORDER BY fails DESC
  LIMIT 50;
$$;

REVOKE ALL ON FUNCTION public.suspicious_login_emails() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.suspicious_login_emails() TO authenticated;