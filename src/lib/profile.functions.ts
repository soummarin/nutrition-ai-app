import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import type { SupabaseClient } from "@supabase/supabase-js";
import { saveBodyAndGoal } from "./profile.server";

export const getMyProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  });

const OnboardingSchema = z.object({
  display_name: z.string().trim().min(1).max(80),
  sex: z.enum(["male", "female", "other"]),
  age: z.number().int().min(10).max(120),
  height_cm: z.number().min(80).max(260),
  weight_kg: z.number().min(25).max(400),
  activity_level: z.enum(["sedentary", "light", "moderate", "active", "very_active"]),
  goal: z.enum(["lose", "maintain", "gain", "recomp"]),
  diet: z.string().trim().max(40).optional().nullable(),
});

async function applyProfile(
  context: { supabase: SupabaseClient<Database>; userId: string },
  data: z.infer<typeof OnboardingSchema>,
  markOnboarded: boolean,
) {
  const { display_name, diet, ...body } = data;
  try {
    const targets = await saveBodyAndGoal(context.supabase, context.userId, body, {
      display_name,
      diet: diet ?? null,
      ...(markOnboarded ? { onboarded_at: new Date().toISOString() } : {}),
    });
    return { ok: true, targets };
  } catch (error) {
    console.error("profile not saved", error);
    throw new Error("Your profile could not be saved. Please try again.");
  }
}

export const saveOnboarding = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => OnboardingSchema.parse(d))
  .handler(async ({ data, context }) => applyProfile(context, data, true));

export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => OnboardingSchema.parse(d))
  .handler(async ({ data, context }) => applyProfile(context, data, false));
