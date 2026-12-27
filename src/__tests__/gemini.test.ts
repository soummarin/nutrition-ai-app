import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { callGemini, embedTexts } from "../lib/gemini.server";

const ask = () => callGemini({ contents: [{ role: "user", parts: [{ text: "Hi" }] }] });
const answer = (body: unknown, status = 200) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(body), { status })),
  );

describe("Gemini calls", () => {
  beforeEach(() => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("joins the answer and leaves the model's thoughts out", async () => {
    const parts = [{ text: "hmm", thought: true }, { text: "Eat " }, { text: "lentils" }];
    answer({ candidates: [{ content: { parts } }] });
    expect(await ask()).toBe("Eat lentils");
  });

  it("says the service is busy on a rate limit", async () => {
    answer({}, 429);
    await expect(ask()).rejects.toThrow(/busy/);
  });

  it("rejects a blocked or empty answer", async () => {
    answer({ promptFeedback: { blockReason: "SAFETY" } });
    await expect(ask()).rejects.toThrow(/could not answer/);
  });

  it("does not call Google without a key", async () => {
    answer({});
    vi.stubEnv("GEMINI_API_KEY", "");
    await expect(ask()).rejects.toThrow(/not configured/);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects an incomplete set of embeddings", async () => {
    answer({ embeddings: [{ values: [1, 0] }] });
    await expect(embedTexts(["a", "b"])).rejects.toThrow(/incomplete/);
  });
});
