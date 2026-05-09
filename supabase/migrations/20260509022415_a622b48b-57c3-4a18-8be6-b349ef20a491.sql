
CREATE POLICY "Users see own ban" ON public.banned_users
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
