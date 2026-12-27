import { createFileRoute } from "@tanstack/react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod/v4";

import type { Database } from "@/integrations/supabase/types";
import { apiGet, apiHandlers, apiPut } from "@/lib/api-route";

const Targets = z.object({ kcal: z.number(), proteinG: z.number(), carbsG: z.number(), fatG: z.number() });

const Goals = z.object({
  sex: z.enum(["male", "female", "other"]),
  age: z.number().int().min(10).max(120),
  heightCm: z.number().min(80).max(260),
  weightKg: z.number().min(25).max(400),
  activityLevel: z.enum(["sedentary", "light", "moderate", "active", "very_active"]),
  goal: z.enum(["lose", "maintain", "gain", "recomp"]),
});

const Profile = z.object({
  displayName: z.string().nullable(),
  targets: Targets.nullable(),
  goals: Goals.nullable(),
});

async function readProfile(supabase: SupabaseClient<Database>, userId: string): Promise<z.input<typeof Profile>> {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "display_name, sex, age, height_cm, weight_kg, activity_level, goal, target_kcal, target_protein_g, target_carbs_g, target_fat_g",
    )
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  const targets = Targets.safeParse({
    kcal: data?.target_kcal,
    proteinG: data?.target_protein_g,
    carbsG: data?.target_carbs_g,
    fatG: data?.target_fat_g,
  });
  const goals = Goals.safeParse({
    sex: data?.sex,
    age: data?.age,
    heightCm: data?.height_cm == null ? undefined : Number(data.height_cm),
    weightKg: data?.weight_kg == null ? undefined : Number(data.weight_kg),
    activityLevel: data?.activity_level,
    goal: data?.goal,
  });
  return {
    displayName: data?.display_name ?? null,
    targets: targets.success ? targets.data : null,
    goals: goals.success ? goals.data : null,
  };
}

export const Route = createFileRoute("/api/public/profile")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getProfile",
        summary: "The caller's name, goals and daily targets; goals and targets are null until they set them.",
        output: Profile,
        handler: ({ supabase, userId }) => readProfile(supabase, userId),
      }),
      apiPut({
        name: "saveGoals",
        summary: "Saves the caller's measurements and goal, and recomputes their daily targets.",
        input: Goals,
        output: Profile,
        handler: async ({ input, supabase, userId }) => {
          const { saveBodyAndGoal } = await import("@/lib/profile.server");
          await saveBodyAndGoal(
            supabase,
            userId,
            {
              sex: input.sex,
              age: input.age,
              height_cm: input.heightCm,
              weight_kg: input.weightKg,
              activity_level: input.activityLevel,
              goal: input.goal,
            },
            { onboarded_at: new Date().toISOString() },
          );
          return readProfile(supabase, userId);
        },
      }),
    ),
  },
});
