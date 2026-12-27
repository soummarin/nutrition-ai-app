-- NutriMind AI — Supabase SQL RLS Isolation Test
-- Proves that Row-Level Security prevents data leakage between User A and User B

BEGIN;

-- Setup test users
DO $$
DECLARE
  user_a UUID := 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  user_b UUID := 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  meal_a_id UUID;
  read_count INT;
BEGIN
  -- 1. Create profiles for User A and User B
  INSERT INTO public.profiles (id, display_name, target_kcal)
  VALUES 
    (user_a, 'User Alice', 2000),
    (user_b, 'User Bob', 2400)
  ON CONFLICT (id) DO NOTHING;

  -- 2. User A logs a confidential meal
  INSERT INTO public.meal_logs (user_id, summary, health_score, total_kcal)
  VALUES (user_a, 'Alice Confidential Lunch Bowl', 85, 520)
  RETURNING id INTO meal_a_id;

  -- 3. Simulate session as User B (set auth context)
  PERFORM set_config('request.jwt.claim.sub', user_b::text, true);
  PERFORM set_config('role', 'authenticated', true);

  -- 4. Test: User B attempts to read User A's meals
  SELECT COUNT(*) INTO read_count
  FROM public.meal_logs
  WHERE user_id = user_a;

  IF read_count > 0 THEN
    RAISE EXCEPTION 'RLS VIOLATION: User B read % meals belonging to User A!', read_count;
  ELSE
    RAISE NOTICE 'RLS PASS: User B sees 0 meals belonging to User A.';
  END IF;

  -- 5. Test: User B attempts to delete User A's meal
  DELETE FROM public.meal_logs WHERE id = meal_a_id;

  -- 6. Switch back to User A and verify meal is still intact
  PERFORM set_config('request.jwt.claim.sub', user_a::text, true);
  
  SELECT COUNT(*) INTO read_count
  FROM public.meal_logs
  WHERE id = meal_a_id;

  IF read_count = 1 THEN
    RAISE NOTICE 'RLS PASS: User A meal was preserved; unauthorized delete by User B had zero effect.';
  ELSE
    RAISE EXCEPTION 'RLS VIOLATION: User B managed to delete User A meal!';
  END IF;

  RAISE NOTICE 'ALL RLS ISOLATION TESTS PASSED SUCCESSFULLY.';
END $$;

ROLLBACK; -- Always rollback test transaction

