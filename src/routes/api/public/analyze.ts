import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { MealItem } from "@/lib/api-schemas/meal";

export const Route = createFileRoute("/api/public/analyze")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "analyzeMealPhoto",
        summary: "Estimates the foods, calories and macros in one meal photo. Counts against the daily AI limit.",
        input: z.object({
          imageBase64: z.string().min(32).max(900_000),
          mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
        }),
        output: z.object({
          name: z.string(),
          kcal: z.number(),
          proteinG: z.number(),
          carbsG: z.number(),
          fatG: z.number(),
          healthScore: z.number(),
          warnings: z.array(z.string()),
          items: z.array(MealItem),
        }),
        handler: async ({ input, supabase, userId }) => {
          const { analyzeMealImage } = await import("@/lib/vision.server");
          let result;
          try {
            result = await analyzeMealImage(supabase, userId, input.mimeType, input.imageBase64);
          } catch (error) {
            if (error instanceof Error && error.message.startsWith("Daily AI limit"))
              throw apiError(429, "Daily AI limit reached");
            throw error;
          }
          const clamp = (value: number, max: number) => Math.min(max, Math.max(0, Math.round(Number(value) || 0)));
          return {
            name: result.summary.slice(0, 280) || result.items.map((i) => i.name).join(", ").slice(0, 280) || "Meal",
            kcal: clamp(result.totals.kcal, 20000),
            proteinG: clamp(result.totals.protein_g, 2000),
            carbsG: clamp(result.totals.carbs_g, 2000),
            fatG: clamp(result.totals.fat_g, 2000),
            healthScore: clamp(result.health_score, 100),
            warnings: result.warnings.map((w) => String(w).slice(0, 60)).slice(0, 20),
            items: result.items.slice(0, 40).map((i) => ({
              name: i.name.slice(0, 80),
              grams: clamp(i.grams, 5000),
              kcal: clamp(i.kcal, 10000),
              proteinG: clamp(i.protein_g, 1000),
              carbsG: clamp(i.carbs_g, 1000),
              fatG: clamp(i.fat_g, 1000),
            })),
          };
        },
      }),
    ),
  },
});
