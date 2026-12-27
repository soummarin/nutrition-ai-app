import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Meal, MEAL_COLUMNS, MealItem, toMeal } from "@/lib/api-schemas/meal";

export const Route = createFileRoute("/api/public/meals")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMeals",
        summary: "The caller's meals eaten at or after `from` and before `to`, newest first.",
        input: z.object({
          from: z.iso.datetime({ offset: true }),
          to: z.iso.datetime({ offset: true }).optional(),
        }),
        output: z.object({ meals: z.array(Meal) }),
        handler: async ({ input, supabase }) => {
          let query = supabase.from("meal_logs").select(MEAL_COLUMNS).gte("eaten_at", input.from);
          if (input.to) query = query.lt("eaten_at", input.to);
          const { data, error } = await query
            .order("eaten_at", { ascending: false })
            .order("id", { ascending: false })
            .limit(300);
          if (error) throw error;
          return { meals: data.map(toMeal) };
        },
      }),
      apiPost({
        name: "createMeal",
        summary: "Logs one meal for the caller, eaten at `eatenAt` or now.",
        input: z.object({
          name: z.string().trim().min(1).max(280),
          kcal: z.number().min(0).max(20000),
          proteinG: z.number().min(0).max(2000),
          carbsG: z.number().min(0).max(2000),
          fatG: z.number().min(0).max(2000),
          healthScore: z.number().min(0).max(100).optional(),
          eatenAt: z.iso.datetime({ offset: true }).optional(),
          items: z.array(MealItem).max(40).optional(),
        }),
        output: Meal,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("meal_logs")
            .insert({
              user_id: userId,
              summary: input.name,
              ...(input.eatenAt ? { eaten_at: input.eatenAt } : {}),
              total_kcal: Math.round(input.kcal),
              total_protein_g: Math.round(input.proteinG),
              total_carbs_g: Math.round(input.carbsG),
              total_fat_g: Math.round(input.fatG),
              health_score: input.healthScore === undefined ? null : Math.round(input.healthScore),
              items: (input.items ?? []).map((item) => ({
                name: item.name,
                grams: item.grams,
                kcal: item.kcal,
                protein_g: item.proteinG,
                carbs_g: item.carbsG,
                fat_g: item.fatG,
                fiber_g: 0,
                confidence: 0,
              })),
            })
            .select(MEAL_COLUMNS)
            .single();
          if (error) throw error;
          return toMeal(data);
        },
      }),
      apiDelete({
        name: "deleteMeal",
        summary: "Deletes one of the caller's meals and its photo.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const { removeMeal } = await import("@/lib/meals.server");
          if (!(await removeMeal(supabase, userId, input.id))) throw apiError(404, "Not found");
          return { id: input.id };
        },
      }),
    ),
  },
});
