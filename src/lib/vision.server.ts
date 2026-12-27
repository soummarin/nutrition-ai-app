import type { SupabaseClient } from "@supabase/supabase-js";
import { checkAndRecordAiUsage } from "./quota.server";
import { AI_MODEL, callGemini } from "./gemini.server";

export type DetectedItem = {
  name: string;
  grams: number;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  confidence: number;
};

export type AnalysisResult = {
  items: DetectedItem[];
  totals: { kcal: number; protein_g: number; carbs_g: number; fat_g: number; fiber_g: number };
  health_score: number;
  summary: string;
  warnings: string[];
  latency_ms: number;
  model_version: string;
};

const SYSTEM = `You are NutriMind's vision nutritionist. Given a meal photo, identify every distinct food item, estimate portion in grams, then compute calories and macros using standard nutrition data (USDA-style averages). Be conservative and realistic. Return ONLY valid JSON matching the requested schema. confidence is 0-100. health_score is 0-100 reflecting nutritional balance, processing level, and macro distribution. summary is one short sentence (<=120 chars). warnings is an array of brief flags (e.g. "high sodium", "added sugar"); empty if none.`;

const JSON_SCHEMA_HINT = `{
  "items": [{"name": string, "grams": number, "kcal": number, "protein_g": number, "carbs_g": number, "fat_g": number, "fiber_g": number, "confidence": number}],
  "totals": {"kcal": number, "protein_g": number, "carbs_g": number, "fat_g": number, "fiber_g": number},
  "health_score": number,
  "summary": string,
  "warnings": string[]
}`;

/** Checks the caller's daily AI quota, then analyses the photo. */
export async function analyzeMealImage(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>,
  userId: string,
  mimeType: string,
  base64Data: string,
): Promise<AnalysisResult> {
  await checkAndRecordAiUsage(supabase, userId, "analyze");
  return analyzePhoto(mimeType, base64Data);
}

/** Asks the model to break one meal photo into items and totals. Also what `npm run eval` measures. */
export async function analyzePhoto(mimeType: string, base64Data: string): Promise<AnalysisResult> {
  const start = Date.now();
  const modelVersion = AI_MODEL;
  const content = await callGemini({
    systemPrompt: `${SYSTEM}\n\nReturn JSON exactly matching:\n${JSON_SCHEMA_HINT}`,
    contents: [
      {
        role: "user",
        parts: [
          {
            text: "Analyze this meal photo. Deconstruct it into individual items with macro estimates. Return JSON only.",
          },
          { inlineData: { mimeType, data: base64Data } },
        ],
      },
    ],
    responseJson: true,
    temperature: 0.1,
  });
  const latency_ms = Date.now() - start;

  let parsed: AnalysisResult;
  try {
    parsed = JSON.parse(content) as AnalysisResult;
  } catch {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("AI returned non-JSON response");
    parsed = JSON.parse(jsonMatch[0]) as AnalysisResult;
  }

  parsed.items = (parsed.items ?? []).map((i) => ({
    name: String(i.name ?? "Unknown item"),
    grams: Math.max(0, Math.round(Number(i.grams) || 0)),
    kcal: Math.max(0, Math.round(Number(i.kcal) || 0)),
    protein_g: Math.max(0, Math.round(Number(i.protein_g) || 0)),
    carbs_g: Math.max(0, Math.round(Number(i.carbs_g) || 0)),
    fat_g: Math.max(0, Math.round(Number(i.fat_g) || 0)),
    fiber_g: Math.max(0, Math.round(Number(i.fiber_g) || 0)),
    confidence: Math.min(100, Math.max(0, Math.round(Number(i.confidence) || 0))),
  }));

  parsed.totals =
    parsed.totals ??
    parsed.items.reduce(
      (a, b) => ({
        kcal: a.kcal + b.kcal,
        protein_g: a.protein_g + b.protein_g,
        carbs_g: a.carbs_g + b.carbs_g,
        fat_g: a.fat_g + b.fat_g,
        fiber_g: a.fiber_g + b.fiber_g,
      }),
      { kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0 },
    );

  parsed.health_score = Math.min(100, Math.max(0, Math.round(Number(parsed.health_score) || 0)));
  parsed.warnings = Array.isArray(parsed.warnings) ? parsed.warnings : [];
  parsed.summary = String(parsed.summary ?? "");
  parsed.latency_ms = latency_ms;
  parsed.model_version = modelVersion;

  return parsed;
}
