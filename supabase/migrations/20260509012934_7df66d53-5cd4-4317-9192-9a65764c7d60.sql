
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.increment_movie_view(uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.suspicious_login_emails() FROM anon, public, authenticated;

GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.increment_movie_view(uuid) TO authenticated;
