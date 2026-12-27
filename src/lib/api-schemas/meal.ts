import { z } from "zod/v4";

// A logged meal as the phone app reads it. Columns are mapped to these names in the routes.
export const Meal = z.object({
  id: z.uuid(),
  eatenAt: z.iso.datetime({ offset: true }),
  name: z.string(),
  kcal: z.number(),
  proteinG: z.number(),
  carbsG: z.number(),
  fatG: z.number(),
  healthScore: z.number().nullable(),
});

export const MEAL_COLUMNS =
  "id, eaten_at, summary, health_score, total_kcal, total_protein_g, total_carbs_g, total_fat_g" as const;

export type MealRow = {
  id: string;
  eaten_at: string;
  summary: string | null;
  health_score: number | null;
  total_kcal: number;
  total_protein_g: number;
  total_carbs_g: number;
  total_fat_g: number;
};

export function toMeal(row: MealRow): z.input<typeof Meal> {
  return {
    id: row.id,
    eatenAt: new Date(row.eaten_at).toISOString(),
    name: row.summary?.trim() || "Meal",
    kcal: row.total_kcal,
    proteinG: row.total_protein_g,
    carbsG: row.total_carbs_g,
    fatG: row.total_fat_g,
    healthScore: row.health_score,
  };
}

export const MealItem = z.object({
  name: z.string().max(80),
  grams: z.number().min(0).max(5000),
  kcal: z.number().min(0).max(10000),
  proteinG: z.number().min(0).max(1000),
  carbsG: z.number().min(0).max(1000),
  fatG: z.number().min(0).max(1000),
});
