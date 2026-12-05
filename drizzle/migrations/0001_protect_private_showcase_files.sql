DROP POLICY "Anyone can view showcase files" ON storage.objects;

CREATE POLICY "Admins can view showcase files"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'showcase' AND public.has_role(auth.uid(), 'admin'));