// Reward badges derived from meal logs, water logs, and macro adherence.
import type { MealRow, TargetProfile } from "./insights";

export type WaterRow = { id: string; logged_at: string; amount_ml: number };

export type Badge = {
  id: string;
  name: string;
  detail: string;
  icon: string;
  earned: boolean;
  progress: number; // 0..100
};

const DAY_MS = 86_400_000;
const startOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

function dayKey(iso: string) {
  return startOfDay(new Date(iso)).getTime();
}

function consecutive(days: Set<number>) {
  let streak = 0;
  let cursor = startOfDay(new Date()).getTime();
  if (!days.has(cursor)) cursor -= DAY_MS;
  while (days.has(cursor)) {
    streak += 1;
    cursor -= DAY_MS;
  }
  return streak;
}

export function mealStreak(meals: MealRow[]) {
  return consecutive(new Set(meals.map((m) => dayKey(m.eaten_at))));
}

export function waterStreak(water: WaterRow[], targetMl: number) {
  const sums = new Map<number, number>();
  for (const w of water) {
    const k = dayKey(w.logged_at);
    sums.set(k, (sums.get(k) ?? 0) + w.amount_ml);
  }
  const goodDays = new Set<number>();
  for (const [k, total] of sums) if (total >= targetMl) goodDays.add(k);
  return consecutive(goodDays);
}

export function todayWaterMl(water: WaterRow[]) {
  const today = startOfDay(new Date()).getTime();
  return water
    .filter((w) => dayKey(w.logged_at) === today)
    .reduce((a, b) => a + b.amount_ml, 0);
}

function macroAdherenceScore(meals: MealRow[], profile: TargetProfile): number {
  // average daily |actual - target|/target across kcal & protein over last 7 days
  if (!profile.target_kcal || !profile.target_protein_g) return 0;
  const byDay = new Map<number, { k: number; p: number }>();
  for (const m of meals) {
    const k = dayKey(m.eaten_at);
    const a = byDay.get(k) ?? { k: 0, p: 0 };
    a.k += m.total_kcal;
    a.p += m.total_protein_g;
    byDay.set(k, a);
  }
  const today = startOfDay(new Date()).getTime();
  const samples: number[] = [];
  for (let i = 1; i <= 7; i++) {
    const day = byDay.get(today - i * DAY_MS);
    if (!day) continue;
    const kDev = Math.abs(day.k - profile.target_kcal) / profile.target_kcal;
    const pDev = Math.abs(day.p - profile.target_protein_g) / profile.target_protein_g;
    samples.push(1 - Math.min(1, (kDev + pDev) / 2));
  }
  if (samples.length === 0) return 0;
  return Math.round(100 * (samples.reduce((a, b) => a + b, 0) / samples.length));
}

export function computeBadges(
  meals: MealRow[],
  water: WaterRow[],
  profile: TargetProfile & { target_water_ml?: number | null },
): { badges: Badge[]; macroAdherence: number; mealStreak: number; waterStreak: number } {
  const ms = mealStreak(meals);
  const waterTarget = profile.target_water_ml ?? 2500;
  const ws = waterStreak(water, waterTarget);
  const adh = macroAdherenceScore(meals, profile);

  const today = startOfDay(new Date()).getTime();
  const todayKcal = meals
    .filter((m) => dayKey(m.eaten_at) === today)
    .reduce((a, b) => a + b.total_kcal, 0);
  const todayMeals = meals.filter((m) => dayKey(m.eaten_at) === today).length;
  const todayWater = todayWaterMl(water);

  const avgHealth =
    meals.length > 0
      ? Math.round(meals.reduce((a, b) => a + (b.health_score ?? 0), 0) / meals.length)
      : 0;

  const badges: Badge[] = [
    {
      id: "first-bite",
      name: "First Bite",
      detail: "Log your first meal",
      icon: "utensils",
      earned: meals.length >= 1,
      progress: Math.min(100, meals.length * 100),
    },
    {
      id: "streak-3",
      name: "Habit Forming",
      detail: "3-day meal streak",
      icon: "flame",
      earned: ms >= 3,
      progress: Math.min(100, Math.round((ms / 3) * 100)),
    },
    {
      id: "streak-7",
      name: "Week Warrior",
      detail: "7-day meal streak",
      icon: "zap",
      earned: ms >= 7,
      progress: Math.min(100, Math.round((ms / 7) * 100)),
    },
    {
      id: "streak-30",
      name: "Iron Discipline",
      detail: "30-day meal streak",
      icon: "trophy",
      earned: ms >= 30,
      progress: Math.min(100, Math.round((ms / 30) * 100)),
    },
    {
      id: "hydrated",
      name: "Hydrated",
      detail: `Hit ${waterTarget}ml today`,
      icon: "droplets",
      earned: todayWater >= waterTarget,
      progress: Math.min(100, Math.round((todayWater / waterTarget) * 100)),
    },
    {
      id: "water-streak-5",
      name: "Hydration Hero",
      detail: "5-day water target streak",
      icon: "waves",
      earned: ws >= 5,
      progress: Math.min(100, Math.round((ws / 5) * 100)),
    },
    {
      id: "macro-master",
      name: "Macro Master",
      detail: "≥80% macro adherence (7d)",
      icon: "target",
      earned: adh >= 80,
      progress: adh,
    },
    {
      id: "clean-eater",
      name: "Clean Eater",
      detail: "Avg health score ≥ 80",
      icon: "leaf",
      earned: avgHealth >= 80,
      progress: avgHealth,
    },
    {
      id: "balanced-day",
      name: "Balanced Day",
      detail: "3+ meals + on-target kcal today",
      icon: "scale",
      earned:
        todayMeals >= 3 &&
        profile.target_kcal != null &&
        Math.abs(todayKcal - profile.target_kcal) <= profile.target_kcal * 0.1,
      progress:
        profile.target_kcal != null
          ? Math.min(100, Math.round((todayMeals / 3) * 50) +
              Math.round(50 * (1 - Math.min(1, Math.abs(todayKcal - profile.target_kcal) / profile.target_kcal))))
          : 0,
    },
  ];

  return { badges, macroAdherence: adh, mealStreak: ms, waterStreak: ws };
}
