import nutritionData from "../../scripts/data/nutrition_guidelines.json";
import { embedTexts } from "./gemini.server";

export interface KnowledgeChunk {
  id: string;
  title: string;
  source: string;
  url: string;
  category: string;
  content: string;
}

export interface RetrievedChunk extends KnowledgeChunk {
  similarity: number;
}

// In-memory cache for embeddings when running locally or during evaluations
const chunkEmbeddingsCache = new Map<string, number[]>();

function dotProduct(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += a[i] * b[i];
  }
  return sum;
}

function magnitude(a: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += a[i] * a[i];
  }
  return Math.sqrt(sum);
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const magA = magnitude(a);
  const magB = magnitude(b);
  if (magA === 0 || magB === 0) return 0;
  return dotProduct(a, b) / (magA * magB);
}

/**
 * Keyword BM25-like scoring with light stemming for hybrid search / fallback
 */
function keywordRelevance(query: string, text: string): number {
  const queryTerms = query
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 2 &&
        ![
          "what",
          "which",
          "when",
          "where",
          "should",
          "does",
          "have",
          "with",
          "from",
          "each",
        ].includes(w),
    );

  if (queryTerms.length === 0) return 0;
  const target = text.toLowerCase();
  let hits = 0;

  for (const term of queryTerms) {
    const stem = term.replace(/(ing|tion|tions|ed|es|s)$/, "");
    if (target.includes(term) || (stem.length >= 3 && target.includes(stem))) {
      hits++;
    }
  }
  return hits / queryTerms.length;
}

let hasWarnedEmbedding = false;

export async function retrieveRelevantKnowledge(
  query: string,
  topK = 3,
  similarityThreshold = 0.5,
): Promise<RetrievedChunk[]> {
  const chunks = nutritionData as KnowledgeChunk[];

  try {
    // 1. Vector retrieval: one request embeds the query and any chunk not embedded yet
    const missing = chunks.filter((c) => !chunkEmbeddingsCache.has(c.id));
    const vectors = await embedTexts([query, ...missing.map((c) => `${c.title}: ${c.content}`)]);
    const queryEmbedding = vectors[0];
    if (!queryEmbedding) throw new Error("No query embedding");
    missing.forEach((c, i) => {
      const v = vectors[i + 1];
      if (v) chunkEmbeddingsCache.set(c.id, v);
    });

    const scored: RetrievedChunk[] = [];
    for (const chunk of chunks) {
      const embedding = chunkEmbeddingsCache.get(chunk.id);
      if (!embedding) continue;
      const sim = cosineSimilarity(queryEmbedding, embedding);
      if (sim >= similarityThreshold) {
        scored.push({ ...chunk, similarity: sim });
      }
    }

    scored.sort((a, b) => b.similarity - a.similarity);
    if (scored.length > 0) {
      return scored.slice(0, topK);
    }
  } catch (err) {
    // If embedding fails (e.g. offline or key not provided), fallback to keyword search
    if (!hasWarnedEmbedding) {
      console.warn("Embedding API unavailable, utilizing semantic keyword retrieval fallback.");
      hasWarnedEmbedding = true;
    }
  }

  // 2. Keyword fallback
  const keywordScored: RetrievedChunk[] = chunks
    .map((chunk) => {
      const score = keywordRelevance(query, `${chunk.title} ${chunk.content} ${chunk.category}`);
      return { ...chunk, similarity: score };
    })
    .filter((c) => c.similarity > 0.1)
    .sort((a, b) => b.similarity - a.similarity);

  return keywordScored.slice(0, topK);
}

export function formatContextForPrompt(chunks: RetrievedChunk[]): string {
  if (chunks.length === 0) return "";

  return (
    "\n\nAUTHORITATIVE NUTRITION KNOWLEDGE CONTEXT (Cite these sources when relevant):\n" +
    chunks
      .map(
        (c, idx) => `[Source ${idx + 1}] "${c.title}" (${c.source}):\n${c.content}\nURL: ${c.url}`,
      )
      .join("\n\n")
  );
}
