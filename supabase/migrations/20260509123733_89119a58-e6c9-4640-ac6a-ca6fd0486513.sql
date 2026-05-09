
INSERT INTO storage.buckets (id, name, public)
VALUES ('downloads', 'downloads', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "downloads public read"
ON storage.objects FOR SELECT
USING (bucket_id = 'downloads');

CREATE POLICY "downloads admin insert"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'downloads' AND public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "downloads admin update"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'downloads' AND public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY "downloads admin delete"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'downloads' AND public.has_role(auth.uid(), 'admin'::public.app_role));
