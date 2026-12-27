import type { SupabaseClient } from "@supabase/supabase-js";
import { TIER_LIMITS, dayStartIso, type Tier } from "./quota";

export async function checkAndRecordAiUsage(
  supabase: SupabaseClient,
  userId: string,
  kind: "analyze" | "coach" | "recipes",
): Promise<void> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("subscription_tier")
    .eq("id", userId)
    .maybeSingle();

  const tier = ((profile?.subscription_tier as Tier) ?? "free") as Tier;
  const limit = TIER_LIMITS[tier] ?? TIER_LIMITS.free;

  if (Number.isFinite(limit)) {
    const { count } = await supabase
      .from("ai_usage")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("used_at", dayStartIso());

    if ((count ?? 0) >= limit) {
      throw new Error(
        `Daily AI limit reached (${limit} on ${tier} tier). Please upgrade tier in Settings to continue.`,
      );
    }
  }

  // Record usage
  await supabase.from("ai_usage").insert({ user_id: userId, kind });
}

