// The one place that talks to Google's Gemini API and sets the models.
const API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const GEMINI_MODEL = "gemini-3.8-flash";
const EMBEDDING_MODEL = "gemini-embedding-2";
const TIMEOUT_MS = 60_000;

/** The label stored with each analysed meal. */
export const AI_MODEL = `google/${GEMINI_MODEL}`;

export type GeminiPart = { text: string } | { inlineData: { mimeType: string; data: string } };

export type GeminiContent = {
  role: "user" | "model";
  parts: GeminiPart[];
};

export type GeminiRequestOptions = {
  systemPrompt?: string;
  contents: GeminiContent[];
  responseJson?: boolean;
  temperature?: number;
};

type GenerateResponse = {
  candidates?: {
    content?: { parts?: { text?: string; thought?: boolean }[] };
    finishReason?: string;
  }[];
  promptFeedback?: { blockReason?: string };
};

type EmbedResponse = { embeddings?: { values?: number[] }[] };

async function post<T>(model: string, method: string, body: unknown): Promise<T> {
  const key = process.env["GEMINI_API_KEY"];
  if (!key) {
    console.error("[ai] GEMINI_API_KEY is not set; see .env.example");
    throw new Error("The AI service is not configured yet.");
  }
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/models/${model}:${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    console.error(`[ai] ${method} did not complete`, error);
    throw new Error("The AI service did not answer. Please try again in a moment.");
  }
  if (!res.ok) {
    console.error(`[ai] ${method} failed with ${res.status}`, (await res.text()).slice(0, 500));
    throw new Error(
      res.status === 429
        ? "The AI service is busy right now. Please try again in a moment."
        : "The AI service could not process this request.",
    );
  }
  return (await res.json()) as T;
}

/** Calls the app's AI model and returns the full text of its answer. */
export async function callGemini(options: GeminiRequestOptions): Promise<string> {
  const data = await post<GenerateResponse>(GEMINI_MODEL, "generateContent", {
    ...(options.systemPrompt
      ? { systemInstruction: { parts: [{ text: options.systemPrompt }] } }
      : {}),
    contents: options.contents,
    generationConfig: {
      temperature: options.temperature ?? 0.2,
      ...(options.responseJson ? { responseMimeType: "application/json" } : {}),
    },
  });

  const candidate = data.candidates?.[0];
  const text = (candidate?.content?.parts ?? [])
    .filter((part) => !part.thought)
    .map((part) => part.text ?? "")
    .join("");
  if (!text.trim()) {
    console.error(
      "[ai] empty answer",
      data.promptFeedback?.blockReason ?? candidate?.finishReason ?? "no reason given",
    );
    throw new Error("The AI could not answer this request. Please try again or rephrase it.");
  }
  return text;
}

/** Embeds several texts in one request; the result keeps the input order. */
export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const data = await post<EmbedResponse>(EMBEDDING_MODEL, "batchEmbedContents", {
    requests: texts.map((text) => ({
      model: `models/${EMBEDDING_MODEL}`,
      content: { parts: [{ text }] },
    })),
  });
  const vectors = (data.embeddings ?? []).map((e) => e.values ?? []);
  if (vectors.length !== texts.length || vectors.some((v) => v.length === 0)) {
    throw new Error("The AI returned an incomplete set of embeddings.");
  }
  return vectors;
}
