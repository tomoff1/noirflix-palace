CREATE TABLE public.referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id uuid NOT NULL,
  referred_id uuid NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own referrals" ON public.referrals FOR SELECT TO authenticated
  USING (auth.uid() = referrer_id OR auth.uid() = referred_id);
CREATE POLICY "Users insert own referred row" ON public.referrals FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = referred_id AND referrer_id <> referred_id);
CREATE INDEX idx_referrals_referrer ON public.referrals(referrer_id);

CREATE OR REPLACE FUNCTION public.referral_count(_user_id uuid)
RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COUNT(*) FROM public.referrals WHERE referrer_id = _user_id;
$$;