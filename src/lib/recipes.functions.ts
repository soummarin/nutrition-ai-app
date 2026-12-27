import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { checkAndRecordAiUsage } from "./quota.server";
import { callGemini } from "./gemini.server";

type RecipeIdea = {
  title: string;
  summary: string;
  ingredients: string[];
  instructions: string[];
  est_kcal: number;
  est_protein_g: number;
  est_carbs_g: number;
  est_fat_g: number;
};

const SYSTEM = `You are NutriMind's recipe chef. Given a list of available ingredients and the user's recent meals + macro targets, propose 3 distinct, realistic meal ideas the user can cook tonight. Prefer using ingredients on hand. Avoid repeating themes from recent meals. Each recipe must include rough macro estimates. Return JSON only.`;

const JSON_HINT = `{ "recipes": [ { "title": string, "summary": string (<=100 chars), "ingredients": string[], "instructions": string[], "est_kcal": number, "est_protein_g": number, "est_carbs_g": number, "est_fat_g": number } ] }`;

export const generateRecipes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    // 1. Quota check
    await checkAndRecordAiUsage(context.supabase, context.userId, "recipes");

    // 2. Fetch context
    const [{ data: profile }, { data: ingredients }, { data: meals }] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("target_kcal, target_protein_g, goal, diet")
        .eq("id", context.userId)
        .maybeSingle(),
      context.supabase
        .from("ingredients")
        .select("name, quantity, unit")
        .eq("user_id", context.userId),
      context.supabase
        .from("meal_logs")
        .select("summary, eaten_at")
        .eq("user_id", context.userId)
        .order("eaten_at", { ascending: false })
        .limit(8),
    ]);

    const ingredientList =
      (ingredients ?? [])
        .map((i: { name: string; quantity: number | null; unit: string | null }) =>
          i.quantity ? `${i.name} (${i.quantity}${i.unit ?? ""})` : i.name,
        )
        .join(", ") || "(pantry empty — suggest common staples)";
    const recentList =
      (meals ?? [])
        .map((m: { summary: string | null }) => m.summary)
        .filter(Boolean)
        .join("; ") || "(no recent meals)";

    const userPrompt = `Available ingredients: ${ingredientList}
Recent meals: ${recentList}
Daily target: ${profile?.target_kcal ?? 2000} kcal, protein ${profile?.target_protein_g ?? 150}g
Goal: ${profile?.goal ?? "maintain"}, Diet: ${profile?.diet ?? "none"}
Generate 3 recipes. Return JSON only matching: ${JSON_HINT}`;

    const content = await callGemini({
      systemPrompt: SYSTEM,
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      responseJson: true,
      temperature: 0.4,
    });

    let parsed: { recipes: RecipeIdea[] };
    try {
      parsed = JSON.parse(content);
    } catch {
      const match = content.match(/\{[\s\S]*\}/);
      parsed = JSON.parse(match?.[0] ?? "{\"recipes\":[]}");
    }
    return { recipes: parsed.recipes ?? [] };
  });

const SaveSchema = z.object({
  title: z.string().min(1).max(120),
  summary: z.string().max(280).optional().default(""),
  ingredients: z.array(z.string().max(120)).max(40),
  instructions: z.array(z.string().max(500)).max(30),
  est_kcal: z.number().int().min(0).max(5000),
  est_protein_g: z.number().int().min(0).max(500),
  est_carbs_g: z.number().int().min(0).max(500),
  est_fat_g: z.number().int().min(0).max(500),
});

export const saveRecipe = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => SaveSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("recipes")
      .insert({ ...data, user_id: context.userId })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const listRecipes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("recipes")
      .select("*")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const planRecipe = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        planned_day: z.string().max(10).nullable(),
        planned_slot: z.string().max(20).nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("recipes")
      .update({ planned_day: data.planned_day, planned_slot: data.planned_slot })
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteRecipe = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("recipes")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
