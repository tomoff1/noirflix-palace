CREATE TABLE IF NOT EXISTS public.request_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address text,
  user_agent text,
  path text,
  method text,
  response_status integer,
  created_at timestamp with time zone DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_request_logs_ip_created 
  ON public.request_logs(ip_address, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_request_logs_created_at 
  ON public.request_logs(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_request_logs_path 
  ON public.request_logs(path, created_at DESC);

CREATE OR REPLACE FUNCTION public.ddos_suspect_ips(
  _threshold integer DEFAULT 200,
  _window_minutes integer DEFAULT 5
)
RETURNS TABLE(ip_address text, request_count bigint, first_seen timestamp with time zone, last_seen timestamp with time zone)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT 
    r.ip_address,
    COUNT(*)::bigint as request_count,
    MIN(r.created_at) as first_seen,
    MAX(r.created_at) as last_seen
  FROM public.request_logs r
  WHERE r.created_at > now() - (_window_minutes || ' minutes')::interval
    AND r.ip_address IS NOT NULL
  GROUP BY r.ip_address
  HAVING COUNT(*) > _threshold
  ORDER BY request_count DESC;
$$;

CREATE OR REPLACE FUNCTION public.request_stats_last_hour()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  result jsonb;
BEGIN
  SELECT jsonb_build_object(
    'total_requests', (SELECT COUNT(*) FROM request_logs WHERE created_at > now() - interval '1 hour'),
    'unique_ips', (SELECT COUNT(DISTINCT ip_address) FROM request_logs WHERE created_at > now() - interval '1 hour'),
    'suspect_count', (SELECT COUNT(*) FROM (
      SELECT ip_address FROM request_logs 
      WHERE created_at > now() - interval '5 minutes' AND ip_address IS NOT NULL
      GROUP BY ip_address HAVING COUNT(*) > 200
    ) t),
    'top_ips', (
      SELECT jsonb_agg(t) FROM (
        SELECT ip_address, COUNT(*)::int as n
        FROM request_logs
        WHERE created_at > now() - interval '1 hour'
        GROUP BY ip_address
        ORDER BY n DESC
        LIMIT 20
      ) t
    ),
    'requests_per_minute', (
      SELECT jsonb_agg(t) FROM (
        SELECT date_trunc('minute', created_at)::timestamp as minute, COUNT(*)::int as n
        FROM request_logs
        WHERE created_at > now() - interval '1 hour'
        GROUP BY 1
        ORDER BY 1
      ) t
    ),
    'top_paths', (
      SELECT jsonb_agg(t) FROM (
        SELECT path, COUNT(*)::int as n
        FROM request_logs
        WHERE created_at > now() - interval '1 hour'
        GROUP BY path
        ORDER BY n DESC
        LIMIT 20
      ) t
    ),
    'status_codes', (
      SELECT jsonb_agg(t) FROM (
        SELECT response_status, COUNT(*)::int as n
        FROM request_logs
        WHERE created_at > now() - interval '1 hour'
        GROUP BY response_status
        ORDER BY n DESC
      ) t
    )
  ) INTO result;
  RETURN result;
END;
$$;