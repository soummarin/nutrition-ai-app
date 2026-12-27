CREATE TABLE public.water_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  amount_ml integer NOT NULL DEFAULT 250,
  logged_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.water_logs TO authenticated;
GRANT ALL ON public.water_logs TO service_role;
ALTER TABLE public.water_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own water" ON public.water_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own water" ON public.water_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own water" ON public.water_logs FOR DELETE USING (auth.uid() = user_id);
CREATE INDEX water_logs_user_time ON public.water_logs(user_id, logged_at DESC);

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS target_water_ml integer DEFAULT 2500;