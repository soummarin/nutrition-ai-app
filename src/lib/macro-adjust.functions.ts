import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { suggestAdjustment } from "./macro-adjust";

export const getMacroAdjustment = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const since = new Date();
    since.setDate(since.getDate() - 28);

    const [{ data: profile }, { data: weights }, { data: meals }] = await Promise.all([
      context.supabase.from("profiles").select("*").eq("id", context.userId).maybeSingle(),
      context.supabase
        .from("weight_logs")
        .select("weight_kg, logged_at")
        .eq("user_id", context.userId)
        .gte("logged_at", since.toISOString())
        .order("logged_at", { ascending: true }),
      context.supabase
        .from("meal_logs")
        .select("eaten_at, total_kcal")
        .eq("user_id", context.userId)
        .gte("eaten_at", since.toISOString()),
    ]);

    if (!profile) throw new Error("Profile not found");
    return suggestAdjustment(
      profile as never,
      (weights ?? []) as never,
      (meals ?? []) as never,
    );
  });

export const applyMacroAdjustment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const since = new Date();
    since.setDate(since.getDate() - 28);
    const [{ data: profile }, { data: weights }, { data: meals }] = await Promise.all([
      context.supabase.from("profiles").select("*").eq("id", context.userId).maybeSingle(),
      context.supabase
        .from("weight_logs")
        .select("weight_kg, logged_at")
        .eq("user_id", context.userId)
        .gte("logged_at", since.toISOString())
        .order("logged_at", { ascending: true }),
      context.supabase
        .from("meal_logs")
        .select("eaten_at, total_kcal")
        .eq("user_id", context.userId)
        .gte("eaten_at", since.toISOString()),
    ]);
    if (!profile) throw new Error("Profile not found");
    const s = suggestAdjustment(profile as never, (weights ?? []) as never, (meals ?? []) as never);
    if (!s.targets) return { ok: false, reason: "No adjustment needed" };
    const { error } = await context.supabase
      .from("profiles")
      .update({
        ...s.targets,
        last_macro_adjusted_at: new Date().toISOString(),
      })
      .eq("id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true, targets: s.targets };
  });
