-- Migration: Meal Analysis Feedback Loop & Metrics
-- Stores model metrics (latency, raw vs corrected values) for active learning feedback loop

ALTER TABLE public.meal_logs
  ADD COLUMN IF NOT EXISTS raw_items JSONB DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS was_corrected BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS model_version TEXT DEFAULT 'gemini-2.5-flash',
  ADD COLUMN IF NOT EXISTS analysis_latency_ms INTEGER DEFAULT NULL;

CREATE TABLE IF NOT EXISTS public.analysis_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_log_id UUID REFERENCES public.meal_logs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  model_version TEXT NOT NULL DEFAULT 'gemini-2.5-flash',
  raw_kcal INTEGER NOT NULL,
  corrected_kcal INTEGER NOT NULL,
  calorie_delta INTEGER NOT NULL,
  items_added_count INTEGER NOT NULL DEFAULT 0,
  items_removed_count INTEGER NOT NULL DEFAULT 0,
  items_modified_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.analysis_feedback TO authenticated;
GRANT ALL ON public.analysis_feedback TO service_role;

ALTER TABLE public.analysis_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "feedback_read_own" ON public.analysis_feedback FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "feedback_insert_own" ON public.analysis_feedback FOR INSERT WITH CHECK (auth.uid() = user_id);

