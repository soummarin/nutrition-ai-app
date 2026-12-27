import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { computeTargets, type Activity, type Goal, type Sex } from "./nutrition";

export type BodyAndGoal = {
  sex: Sex;
  age: number;
  height_cm: number;
  weight_kg: number;
  activity_level: Activity;
  goal: Goal;
};

/** Saves the caller's measurements and goal, with the daily targets computed from them. */
export async function saveBodyAndGoal(
  supabase: SupabaseClient<Database>,
  userId: string,
  body: BodyAndGoal,
  extra: { display_name?: string; diet?: string | null; onboarded_at?: string } = {},
) {
  const targets = computeTargets(body);
  const { error } = await supabase
    .from("profiles")
    .upsert({ id: userId, ...extra, ...body, ...targets });
  if (error) throw error;
  return targets;
}
