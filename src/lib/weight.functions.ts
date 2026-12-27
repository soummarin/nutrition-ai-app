import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const listWeights = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const since = new Date();
    since.setDate(since.getDate() - 60);
    const { data, error } = await context.supabase
      .from("weight_logs")
      .select("id, weight_kg, logged_at")
      .eq("user_id", context.userId)
      .gte("logged_at", since.toISOString())
      .order("logged_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const logWeight = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({ weight_kg: z.number().min(25).max(400) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("weight_logs")
      .insert({ user_id: context.userId, weight_kg: data.weight_kg });
    if (error) throw new Error(error.message);
    // Also update profile.weight_kg so TDEE stays current
    await context.supabase
      .from("profiles")
      .update({ weight_kg: data.weight_kg })
      .eq("id", context.userId);
    return { ok: true };
  });
