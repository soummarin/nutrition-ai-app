// Subscription tier limits for AI analysis (per day).
export type Tier = "free" | "pro" | "unlimited";

export const TIER_LIMITS: Record<Tier, number> = {
  free: 5,
  pro: 50,
  unlimited: Infinity,
};

export function tierLabel(t: Tier): string {
  return t === "free" ? "Free" : t === "pro" ? "Pro" : "Unlimited";
}

export function dayStartIso(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}
