// Personalized insight engine. Pure functions over meal_logs + profile targets.

export type MealRow = {
  id: string;
  eaten_at: string;
  summary: string | null;
  health_score: number | null;
  total_kcal: number;
  total_protein_g: number;
  total_carbs_g: number;
  total_fat_g: number;
  total_fiber_g: number;
  warnings: unknown;
  image_path?: string | null;
};

export type TargetProfile = {
  target_kcal: number | null;
  target_protein_g: number | null;
  target_carbs_g: number | null;
  target_fat_g: number | null;
  target_fiber_g: number | null;
};

export type Insight = {
  id: string;
  tone: "good" | "warn" | "info";
  title: string;
  detail: string;
};

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function groupByDay(rows: MealRow[]): Map<number, MealRow[]> {
  const out = new Map<number, MealRow[]>();
  for (const r of rows) {
    const k = startOfDay(new Date(r.eaten_at)).getTime();
    const a = out.get(k) ?? [];
    a.push(r);
    out.set(k, a);
  }
  return out;
}

export function loggingStreak(rows: MealRow[]): number {
  if (rows.length === 0) return 0;
  const days = new Set(
    rows.map((r) => startOfDay(new Date(r.eaten_at)).getTime()),
  );
  let streak = 0;
  const today = startOfDay(new Date()).getTime();
  // Streak counts back from today (today optional — counts yesterday too)
  let cursor = today;
  if (!days.has(cursor)) cursor -= DAY_MS;
  while (days.has(cursor)) {
    streak += 1;
    cursor -= DAY_MS;
  }
  return streak;
}

export function computeInsights(rows: MealRow[], profile: TargetProfile): Insight[] {
  const out: Insight[] = [];
  const today = startOfDay(new Date()).getTime();
  const yesterday = today - DAY_MS;
  const grouped = groupByDay(rows);

  // 1. Streak
  const streak = loggingStreak(rows);
  if (streak >= 3) {
    out.push({
      id: "streak",
      tone: "good",
      title: `${streak}-day logging streak`,
      detail: "Consistency compounds. Keep snapping meals to refine your model.",
    });
  } else if (streak === 0 && rows.length > 0) {
    out.push({
      id: "no-today",
      tone: "info",
      title: "Streak paused",
      detail: "No meals logged yet today. Snap your next meal to extend your streak.",
    });
  }

  // 2. Yesterday macro deviation
  const yMeals = grouped.get(yesterday) ?? [];
  if (yMeals.length > 0 && profile.target_kcal && profile.target_protein_g) {
    const kcal = yMeals.reduce((a, b) => a + b.total_kcal, 0);
    const protein = yMeals.reduce((a, b) => a + b.total_protein_g, 0);
    const fiber = yMeals.reduce((a, b) => a + b.total_fiber_g, 0);
    const kcalDelta = kcal - profile.target_kcal;
    if (Math.abs(kcalDelta) > profile.target_kcal * 0.15) {
      out.push({
        id: "kcal-dev",
        tone: kcalDelta > 0 ? "warn" : "info",
        title:
          kcalDelta > 0
            ? `+${kcalDelta} kcal over target yesterday`
            : `${kcalDelta} kcal under target yesterday`,
        detail:
          kcalDelta > 0
            ? "A consistent surplus slows fat-loss goals. Consider lighter portions today."
            : "Sustained deficits can stall metabolism. Add a balanced snack today.",
      });
    }
    const proteinShort = profile.target_protein_g - protein;
    if (proteinShort > profile.target_protein_g * 0.2) {
      out.push({
        id: "protein-short",
        tone: "warn",
        title: `Protein short by ${proteinShort}g yesterday`,
        detail: "Aim to front-load protein at breakfast and lunch to hit target.",
      });
    }
    if (profile.target_fiber_g && fiber < profile.target_fiber_g * 0.6) {
      out.push({
        id: "fiber-low",
        tone: "warn",
        title: "Low fiber pattern detected",
        detail: "Add vegetables, legumes, or whole grains to support gut and satiety.",
      });
    }
  }

  // 3. 7d average health score trend
  const last7Days = Array.from({ length: 7 }, (_, i) => today - i * DAY_MS);
  const scores: number[] = [];
  for (const d of last7Days) {
    const ms = grouped.get(d);
    if (ms && ms.length > 0) {
      const avg = ms.reduce((a, b) => a + (b.health_score ?? 0), 0) / ms.length;
      scores.push(avg);
    }
  }
  if (scores.length >= 4) {
    const half = Math.floor(scores.length / 2);
    const recent = scores.slice(0, half).reduce((a, b) => a + b, 0) / half;
    const prior = scores.slice(half).reduce((a, b) => a + b, 0) / (scores.length - half);
    const diff = Math.round(recent - prior);
    if (Math.abs(diff) >= 6) {
      out.push({
        id: "health-trend",
        tone: diff > 0 ? "good" : "warn",
        title: diff > 0 ? `Health score trending up (+${diff})` : `Health score dropping (${diff})`,
        detail:
          diff > 0
            ? "Your recent meals score higher than earlier this week. Keep it up."
            : "Your recent meals score lower. Watch processed foods and added sugar.",
      });
    }
  }

  // 4. Repeated warnings
  const warningCount = new Map<string, number>();
  for (const r of rows) {
    const ws = Array.isArray(r.warnings) ? (r.warnings as string[]) : [];
    for (const w of ws) warningCount.set(w, (warningCount.get(w) ?? 0) + 1);
  }
  const top = [...warningCount.entries()].sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] >= 3) {
    out.push({
      id: "warn-repeat",
      tone: "warn",
      title: `"${top[0]}" flagged in ${top[1]} meals`,
      detail: "Recurring warning across recent logs. Consider a small swap this week.",
    });
  }

  if (out.length === 0) {
    out.push({
      id: "starter",
      tone: "info",
      title: "Log a few more meals to unlock insights",
      detail: "Insights sharpen after 3+ days of consistent logging.",
    });
  }

  return out;
}
