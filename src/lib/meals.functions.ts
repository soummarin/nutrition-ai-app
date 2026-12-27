import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { removeMeal } from "./meals.server";

const ItemSchema = z.object({
  name: z.string().max(80),
  grams: z.number().min(0).max(5000),
  kcal: z.number().min(0).max(10000),
  protein_g: z.number().min(0).max(1000),
  carbs_g: z.number().min(0).max(1000),
  fat_g: z.number().min(0).max(1000),
  fiber_g: z.number().min(0).max(1000),
  confidence: z.number().min(0).max(100),
});

const SaveSchema = z.object({
  summary: z.string().max(280).optional().default(""),
  health_score: z.number().min(0).max(100),
  totals: z.object({
    kcal: z.number().min(0).max(20000),
    protein_g: z.number().min(0).max(2000),
    carbs_g: z.number().min(0).max(2000),
    fat_g: z.number().min(0).max(2000),
    fiber_g: z.number().min(0).max(2000),
  }),
  items: z.array(ItemSchema).max(40),
  raw_items: z.array(ItemSchema).max(40).optional().nullable(),
  was_corrected: z.boolean().optional().default(false),
  model_version: z.string().max(80).optional().default("google/gemini-3.8-flash"),
  analysis_latency_ms: z.number().optional().nullable(),
  warnings: z.array(z.string().max(60)).max(20).default([]),
  image_path: z.string().max(300).optional().nullable(),
  // Set for a meal logged offline, which is saved later than it was eaten.
  eaten_at: z.string().datetime().optional(),
});

export const saveMealLog = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => SaveSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("meal_logs")
      .insert({
        user_id: context.userId,
        ...(data.eaten_at ? { eaten_at: data.eaten_at } : {}),
        summary: data.summary,
        health_score: Math.round(data.health_score),
        total_kcal: Math.round(data.totals.kcal),
        total_protein_g: Math.round(data.totals.protein_g),
        total_carbs_g: Math.round(data.totals.carbs_g),
        total_fat_g: Math.round(data.totals.fat_g),
        total_fiber_g: Math.round(data.totals.fiber_g),
        items: data.items,
        raw_items: data.raw_items ?? null,
        was_corrected: data.was_corrected,
        model_version: data.model_version,
        analysis_latency_ms: data.analysis_latency_ms ?? null,
        warnings: data.warnings,
        image_path: data.image_path ?? null,
      } as never)
      .select("id, eaten_at")
      .single();
    if (error) throw new Error(error.message);

    // If user made corrections, record active learning feedback
    if (row && data.raw_items && data.raw_items.length > 0) {
      const rawKcal = data.raw_items.reduce((s, it) => s + it.kcal, 0);
      const correctedKcal = Math.round(data.totals.kcal);
      // Correction log is best-effort: a failure here must never block saving the meal.
      const { error: feedbackError } = await context.supabase.from("analysis_feedback").insert({
        meal_log_id: row.id,
        user_id: context.userId,
        model_version: data.model_version,
        raw_kcal: rawKcal,
        corrected_kcal: correctedKcal,
        calorie_delta: correctedKcal - rawKcal,
        items_added_count: Math.max(0, data.items.length - data.raw_items.length),
        items_removed_count: Math.max(0, data.raw_items.length - data.items.length),
        items_modified_count: data.was_corrected ? 1 : 0,
      });
      if (feedbackError) console.warn("analysis_feedback insert failed:", feedbackError.message);
    }

    return row;
  });

export const listMyMeals = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const since = new Date();
    since.setDate(since.getDate() - 7);
    const { data, error } = await context.supabase
      .from("meal_logs")
      .select(
        "id, eaten_at, summary, health_score, total_kcal, total_protein_g, total_carbs_g, total_fat_g, total_fiber_g, warnings, image_path",
      )
      .gte("eaten_at", since.toISOString())
      .order("eaten_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const RangeSchema = z.object({
  from: z.string().datetime(),
  to: z.string().datetime(),
});

export const listMealsRange = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => RangeSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("meal_logs")
      .select(
        "id, eaten_at, summary, health_score, total_kcal, total_protein_g, total_carbs_g, total_fat_g, total_fiber_g, warnings, image_path",
      )
      .gte("eaten_at", data.from)
      .lte("eaten_at", data.to)
      .order("eaten_at", { ascending: false })
      .limit(1000);
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

const UpdateSchema = z.object({
  id: z.string().uuid(),
  summary: z.string().max(280),
  health_score: z.number().min(0).max(100),
  total_kcal: z.number().min(0).max(20000),
  total_protein_g: z.number().min(0).max(2000),
  total_carbs_g: z.number().min(0).max(2000),
  total_fat_g: z.number().min(0).max(2000),
  total_fiber_g: z.number().min(0).max(2000),
});

export const updateMealLog = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => UpdateSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { id, ...patch } = data;
    const { error } = await context.supabase
      .from("meal_logs")
      .update({
        summary: patch.summary,
        health_score: Math.round(patch.health_score),
        total_kcal: Math.round(patch.total_kcal),
        total_protein_g: Math.round(patch.total_protein_g),
        total_carbs_g: Math.round(patch.total_carbs_g),
        total_fat_g: Math.round(patch.total_fat_g),
        total_fiber_g: Math.round(patch.total_fiber_g),
      })
      .eq("id", id)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteMealLog = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    try {
      await removeMeal(context.supabase, context.userId, data.id);
    } catch (error) {
      console.error("meal not deleted", error);
      throw new Error("The meal could not be deleted. Please try again.");
    }
    return { ok: true };
  });

