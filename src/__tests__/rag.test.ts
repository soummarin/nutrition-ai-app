import { describe, it, expect } from "vitest";
import { cosineSimilarity, retrieveRelevantKnowledge } from "../lib/rag.server";

describe("RAG Retrieval & Math", () => {
  it("calculates exact cosine similarity for identical vectors", () => {
    const a = [0.2, 0.5, 0.8, -0.3];
    const b = [0.2, 0.5, 0.8, -0.3];
    expect(cosineSimilarity(a, b)).toBeCloseTo(1.0, 5);
  });

  it("calculates zero cosine similarity for orthogonal vectors", () => {
    const a = [1.0, 0.0];
    const b = [0.0, 1.0];
    expect(cosineSimilarity(a, b)).toBeCloseTo(0.0, 5);
  });

  it("calculates negative similarity for opposite vectors", () => {
    const a = [1.0, 2.0];
    const b = [-1.0, -2.0];
    expect(cosineSimilarity(a, b)).toBeCloseTo(-1.0, 5);
  });

  it("retrieves relevant chunks for protein requirements query", async () => {
    const results = await retrieveRelevantKnowledge("how much protein per kg for athletes", 3);
    expect(results.length).toBeGreaterThan(0);
    const titles = results.map((r) => r.title.toLowerCase());
    expect(titles.some((t) => t.includes("protein"))).toBe(true);
  });

  it("retrieves relevant chunks for fiber recommendations", async () => {
    const results = await retrieveRelevantKnowledge("daily dietary fiber grams for men", 3);
    expect(results.length).toBeGreaterThan(0);
    const titles = results.map((r) => r.title.toLowerCase());
    expect(titles.some((t) => t.includes("fiber"))).toBe(true);
  });
});

