import type { SupabaseClient } from "@supabase/supabase-js";
import { checkAndRecordAiUsage } from "./quota.server";
import { callGemini, type GeminiContent } from "./gemini.server";
import { SITE_URL } from "./site";
import { retrieveRelevantKnowledge, formatContextForPrompt } from "./rag.server";
import { checkSafetyViolation } from "./coach-safety";

export type CoachMessage = { role: "user" | "assistant"; content: string };
export type CoachAnswer = {
  reply: string;
  sources: { title: string; source: string; url: string }[];
};

/** Checks the daily AI quota and the safety rules, then answers with the caller's profile and last week of meals. */
export async function answerCoach(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>,
  userId: string,
  messages: CoachMessage[],
): Promise<CoachAnswer> {
  // 1. Server-side daily quota enforcement
  await checkAndRecordAiUsage(supabase, userId, "coach");

  // 2. Identify latest user query for RAG and safety checks
  const userMessages = messages.filter((m) => m.role === "user");
  const latestQuery = userMessages[userMessages.length - 1]?.content || "";

  // 3. Safety checks
  const safety = checkSafetyViolation(latestQuery);
  if (safety.violated) {
    return {
      reply: safety.reason!,
      sources: [
        {
          title: "NutriMind Clinical AI Safety Specification",
          source: "Scope of Practice & Clinical Refusal Protocol",
          url: `${SITE_URL}/terms`,
        },
      ],
    };
  }

  // 4. RAG Retrieval from curated authoritative knowledge base
  const retrievedChunks = await retrieveRelevantKnowledge(latestQuery, 3);
  const ragContext = formatContextForPrompt(retrievedChunks);

  // 5. Build user context from profile + recent 7-day meals
  const since = new Date();
  since.setDate(since.getDate() - 7);
  const [{ data: profile }, { data: meals }] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "display_name, sex, age, goal, activity_level, weight_kg, height_cm, target_kcal, target_protein_g, target_carbs_g, target_fat_g, target_fiber_g, diet",
      )
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("meal_logs")
      .select(
        "eaten_at, summary, health_score, total_kcal, total_protein_g, total_carbs_g, total_fat_g",
      )
      .eq("user_id", userId)
      .gte("eaten_at", since.toISOString())
      .order("eaten_at", { ascending: false })
      .limit(20),
  ]);

  const sys = `You are NutriMind's evidence-based AI nutrition coach. Reply in the user's language (detect from their message; default English).
Answer questions based on the provided AUTHORITATIVE NUTRITION KNOWLEDGE CONTEXT whenever relevant.
When using facts from the context, cite them directly (e.g. "[Source 1]" or mention the organization like "According to the USDA/WHO/ISSN").
If the provided context does not cover the question and you do not know the answer with high clinical certainty, state honestly that evidence-based guidance is limited on this topic rather than speculating.
Keep answers concise (under 200 words), actionable, and specific to the user's numbers.
Never invent lab values, diagnose medical conditions, or recommend extreme fasting/diets. State that you are an AI nutritional guide, not a medical doctor.

USER PROFILE:
${JSON.stringify(profile ?? {}, null, 2)}

RECENT MEALS (last 7 days, newest first):
${JSON.stringify(meals ?? [], null, 2)}
${ragContext}`;

  // Convert messages for Gemini
  const contents: GeminiContent[] = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const reply = await callGemini({
    systemPrompt: sys,
    contents,
    temperature: 0.2,
  });

  const sources = retrievedChunks.map((c) => ({
    title: c.title,
    source: c.source,
    url: c.url,
  }));

  return { reply, sources };
}
