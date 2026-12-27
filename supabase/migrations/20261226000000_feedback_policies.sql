-- Correction log: the policies evaluate auth.uid() once per query instead of once per row, and only for
-- signed-in callers. Who sees what does not change.
DROP POLICY IF EXISTS "feedback_read_own" ON public.analysis_feedback;
DROP POLICY IF EXISTS "feedback_insert_own" ON public.analysis_feedback;

CREATE POLICY "feedback_read_own" ON public.analysis_feedback
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "feedback_insert_own" ON public.analysis_feedback
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE INDEX IF NOT EXISTS analysis_feedback_user_idx ON public.analysis_feedback (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS analysis_feedback_meal_idx ON public.analysis_feedback (meal_log_id);
