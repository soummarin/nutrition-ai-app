// Pure nutrition math helpers (TDEE, macro targets). Client + server safe.

export type Sex = "male" | "female" | "other";
export type Activity = "sedentary" | "light" | "moderate" | "active" | "very_active";
export type Goal = "lose" | "maintain" | "gain" | "recomp";

const ACTIVITY_MULT: Record<Activity, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

const GOAL_DELTA: Record<Goal, number> = {
  lose: -0.2,
  maintain: 0,
  gain: 0.15,
  recomp: -0.05,
};

export type Targets = {
  bmr_kcal: number;
  tdee_kcal: number;
  target_kcal: number;
  target_protein_g: number;
  target_carbs_g: number;
  target_fat_g: number;
  target_fiber_g: number;
};

// Mifflin-St Jeor BMR
export function computeTargets(input: {
  sex: Sex;
  age: number;
  height_cm: number;
  weight_kg: number;
  activity_level: Activity;
  goal: Goal;
}): Targets {
  const { sex, age, height_cm, weight_kg, activity_level, goal } = input;
  const base = 10 * weight_kg + 6.25 * height_cm - 5 * age;
  const bmr = sex === "male" ? base + 5 : sex === "female" ? base - 161 : base - 78;
  const tdee = bmr * ACTIVITY_MULT[activity_level];
  const target = tdee * (1 + GOAL_DELTA[goal]);

  // Protein: 2.0 g/kg for lose/recomp, 1.6 for maintain/gain
  const proteinPerKg = goal === "lose" || goal === "recomp" ? 2.0 : 1.6;
  const protein_g = Math.round(weight_kg * proteinPerKg);
  // Fat: 25% kcal -> /9
  const fat_g = Math.round((target * 0.25) / 9);
  // Carbs: remainder /4
  const carbKcal = target - protein_g * 4 - fat_g * 9;
  const carbs_g = Math.max(0, Math.round(carbKcal / 4));
  // Fiber: 14 g per 1000 kcal
  const fiber_g = Math.round((target / 1000) * 14);

  return {
    bmr_kcal: Math.round(bmr),
    tdee_kcal: Math.round(tdee),
    target_kcal: Math.round(target),
    target_protein_g: protein_g,
    target_carbs_g: carbs_g,
    target_fat_g: fat_g,
    target_fiber_g: fiber_g,
  };
}
