import { localDay } from "./dates";
// Smart macro adjustment — analyze weight trend + intake deviation
// and suggest a kcal/macro nudge.

import { computeTargets, type Activity, type Goal, type Sex } from "./nutrition";

export type WeightPoint = { weight_kg: number; logged_at: string };
export type MealPoint = { eaten_at: string; total_kcal: number };

export type AdjustmentSuggestion = {
  reason: string;
  tone: "good" | "warn" | "info";
  weeklyTrendKg: number | null; // signed kg/week, null if not enough data
  avgKcal: number | null;
  targetKcalCurrent: number;
  targetKcalSuggested: number;
  deltaKcal: number;
  targets: ReturnType<typeof computeTargets> | null;
};

type Profile = {
  sex: Sex | string | null;
  age: number | null;
  height_cm: number | null;
  weight_kg: number | null;
  activity_level: Activity | string | null;
  goal: Goal | string | null;
  target_kcal: number | null;
};

function weeklyTrend(weights: WeightPoint[]): number | null {
  if (weights.length < 4) return null;
  // Simple linear regression slope (kg/day) → kg/week
  const sorted = [...weights].sort(
    (a, b) => new Date(a.logged_at).getTime() - new Date(b.logged_at).getTime(),
  );
  const t0 = new Date(sorted[0].logged_at).getTime();
  const xs = sorted.map((w) => (new Date(w.logged_at).getTime() - t0) / 86_400_000);
  const ys = sorted.map((w) => w.weight_kg);
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  if (den === 0) return 0;
  return (num / den) * 7;
}

function avgDailyKcal(meals: MealPoint[], days = 14): number | null {
  if (meals.length === 0) return null;
  const since = Date.now() - days * 86_400_000;
  const recent = meals.filter((m) => new Date(m.eaten_at).getTime() >= since);
  if (recent.length === 0) return null;
  // group by date
  const byDay: Record<string, number> = {};
  for (const m of recent) {
    const key = localDay(new Date(m.eaten_at));
    byDay[key] = (byDay[key] ?? 0) + (m.total_kcal ?? 0);
  }
  const totals = Object.values(byDay);
  if (totals.length === 0) return null;
  return Math.round(totals.reduce((a, b) => a + b, 0) / totals.length);
}

export function suggestAdjustment(
  profile: Profile,
  weights: WeightPoint[],
  meals: MealPoint[],
): AdjustmentSuggestion {
  const trend = weeklyTrend(weights);
  const avg = avgDailyKcal(meals);
  const currentTarget = profile.target_kcal ?? 0;
  const goal = (profile.goal ?? "maintain") as Goal;

  // Default: no adjustment
  let delta = 0;
  let tone: AdjustmentSuggestion["tone"] = "info";
  let reason = "Trend stable. Targets stay the same.";

  if (trend !== null) {
    // Desired trend per goal (kg/week)
    const desired =
      goal === "lose" ? -0.4 : goal === "gain" ? 0.3 : goal === "recomp" ? -0.1 : 0;
    const drift = trend - desired; // positive => trending too high vs desired
    if (Math.abs(drift) > 0.25) {
      // ~110 kcal/day per 0.1 kg/week
      delta = Math.round(-drift * 1100);
      // Cap to ±300 kcal step so changes are conservative
      delta = Math.max(-300, Math.min(300, delta));
      tone = "warn";
      reason =
        drift > 0
          ? `Weight trending +${trend.toFixed(2)} kg/wk vs goal ${desired.toFixed(2)} — recommend lowering kcal by ${Math.abs(delta)}.`
          : `Weight trending ${trend.toFixed(2)} kg/wk vs goal ${desired.toFixed(2)} — recommend raising kcal by ${Math.abs(delta)}.`;
    } else {
      tone = "good";
      reason = `On-track. Trend ${trend.toFixed(2)} kg/wk matches your ${goal} goal.`;
    }
  } else if (avg !== null && currentTarget > 0) {
    const diff = avg - currentTarget;
    if (Math.abs(diff) > 250) {
      delta = Math.round(diff / -2); // partial corrective
      tone = "warn";
      reason = `14-day intake averages ${avg} kcal vs target ${currentTarget} — suggested nudge ${delta > 0 ? "+" : ""}${delta}.`;
    } else {
      reason = `Intake within ${Math.round(diff)} kcal of target. Holding steady.`;
    }
  } else {
    reason = "Log weight regularly to enable smart adjustments.";
  }

  let targets = null as AdjustmentSuggestion["targets"];
  if (
    delta !== 0 &&
    profile.sex &&
    profile.age &&
    profile.height_cm &&
    profile.weight_kg &&
    profile.activity_level
  ) {
    const base = computeTargets({
      sex: profile.sex as Sex,
      age: profile.age,
      height_cm: Number(profile.height_cm),
      weight_kg: Number(profile.weight_kg),
      activity_level: profile.activity_level as Activity,
      goal: goal as Goal,
    });
    const newKcal = Math.max(1200, base.target_kcal + delta);
    const protein_g = base.target_protein_g;
    const fat_g = Math.round((newKcal * 0.25) / 9);
    const carbs_g = Math.max(0, Math.round((newKcal - protein_g * 4 - fat_g * 9) / 4));
    const fiber_g = Math.round((newKcal / 1000) * 14);
    targets = {
      bmr_kcal: base.bmr_kcal,
      tdee_kcal: base.tdee_kcal,
      target_kcal: newKcal,
      target_protein_g: protein_g,
      target_carbs_g: carbs_g,
      target_fat_g: fat_g,
      target_fiber_g: fiber_g,
    };
  }

  return {
    reason,
    tone,
    weeklyTrendKg: trend,
    avgKcal: avg,
    targetKcalCurrent: currentTarget,
    targetKcalSuggested: targets?.target_kcal ?? currentTarget,
    deltaKcal: delta,
    targets,
  };
}
