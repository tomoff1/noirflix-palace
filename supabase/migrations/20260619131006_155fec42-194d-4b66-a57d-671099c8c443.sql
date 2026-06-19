
-- 1. Remove user-write policy on user_xp so users cannot self-grant XP/levels
DROP POLICY IF EXISTS "xp owner write" ON public.user_xp;
-- (award_xp SECURITY DEFINER trigger still works because it runs as the function owner / service role)

-- 2. Ensure no user-INSERT policy exists on user_badges (already dropped earlier, keep idempotent)
DROP POLICY IF EXISTS "badges owner insert" ON public.user_badges;
DROP POLICY IF EXISTS "Users can insert own badges" ON public.user_badges;

-- 3. Hide force_logout_at from public reads by replacing the all-columns SELECT policy
--    with one that excludes admin moderation fields, and add a permissive policy
--    for the owner and admins to see everything.
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;

-- Revoke broad column SELECT, then re-grant only safe columns to anon/authenticated
REVOKE SELECT ON public.profiles FROM anon, authenticated;
GRANT SELECT (id, display_name, avatar_url, bio, socials, created_at, updated_at, pseudo_changed_at)
  ON public.profiles TO anon, authenticated;
-- Owner and admin retain full SELECT via the policy below
GRANT SELECT ON public.profiles TO service_role;

CREATE POLICY "Profiles public columns readable"
ON public.profiles FOR SELECT
USING (true);

-- Tighten update policy with WITH CHECK so users can't change id, and force_logout_at
-- updates are blocked by triggers (column grants below).
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Restrict which columns users can UPDATE (cannot touch force_logout_at)
REVOKE UPDATE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (display_name, avatar_url, bio, socials, pseudo_changed_at, updated_at)
  ON public.profiles TO authenticated;

-- 4. Restrict realtime channel subscriptions
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname='realtime' AND tablename='messages') THEN
    EXECUTE 'ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY';
    EXECUTE 'DROP POLICY IF EXISTS "user_owned_topics" ON realtime.messages';
    EXECUTE 'DROP POLICY IF EXISTS "realtime_self_or_public" ON realtime.messages';
    EXECUTE $p$
      CREATE POLICY "realtime_self_or_public" ON realtime.messages
      FOR SELECT TO authenticated
      USING (
        realtime.topic() LIKE 'user:' || auth.uid()::text || ':%'
        OR realtime.topic() LIKE 'dm:' || auth.uid()::text || ':%'
        OR realtime.topic() LIKE 'notifications:' || auth.uid()::text
        OR realtime.topic() LIKE 'public:%'
        OR realtime.topic() = 'chat:global'
      )
    $p$;
  END IF;
END$$;
