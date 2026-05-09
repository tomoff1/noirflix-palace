CREATE OR REPLACE FUNCTION public.suspicious_login_emails()
RETURNS TABLE(email TEXT, fails BIGINT, last_try TIMESTAMPTZ)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Admin requis';
  END IF;
  RETURN QUERY
    SELECT la.email, COUNT(*) AS fails, MAX(la.created_at) AS last_try
    FROM public.login_attempts la
    WHERE la.success = false AND la.created_at > now() - interval '1 hour'
    GROUP BY la.email
    HAVING COUNT(*) >= 5
    ORDER BY fails DESC
    LIMIT 50;
END;
$$;