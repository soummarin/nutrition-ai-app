import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { TIER_LIMITS, dayStartIso, type Tier } from "./quota";

export const getMyQuota = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [{ data: profile }, { count }] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("subscription_tier")
        .eq("id", context.userId)
        .maybeSingle(),
      context.supabase
        .from("ai_usage")
        .select("*", { count: "exact", head: true })
        .eq("user_id", context.userId)
        .gte("used_at", dayStartIso()),
    ]);
    const tier = ((profile?.subscription_tier as Tier) ?? "free") as Tier;
    const limit = TIER_LIMITS[tier] ?? TIER_LIMITS.free;
    const used = count ?? 0;
    return {
      tier,
      used,
      limit: Number.isFinite(limit) ? limit : -1, // -1 = unlimited (json safe)
      remaining: Number.isFinite(limit) ? Math.max(0, limit - used) : -1,
    };
  });

export const setMyTier = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({ tier: z.enum(["free", "pro", "unlimited"]) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("profiles")
      .update({ subscription_tier: data.tier })
      .eq("id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true, tier: data.tier };
  });
