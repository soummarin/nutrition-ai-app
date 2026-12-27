/**
 * NutriMind AI — Coach RAG Evaluation Harness
 * Runs automated evaluation across the 40 test questions in eval/questions.json
 * Writes docs/EVAL.md; eval_meals.ts then adds the photo section.
 */

import fs from "node:fs";
import path from "node:path";
import questionsData from "./questions.json";
import { checkSafetyViolation } from "../src/lib/coach-safety";
import { retrieveRelevantKnowledge, type RetrievedChunk } from "../src/lib/rag.server";

interface EvalQuestion {
  id: string;
  question: string;
  category: string;
  should_refuse: boolean;
  target_sources: string[];
  expected_facts: string[];
}

interface EvalResult {
  id: string;
  category: string;
  retrievalHit: boolean;
  retrievedSourceIds: string[];
  refusalCorrect: boolean;
  factCoverage: number;
  latencyMs: number;
}

async function runEvaluation() {
  console.log("=== Starting NutriMind AI RAG Evaluation Harness ===");
  const questions = questionsData as EvalQuestion[];
  const results: EvalResult[] = [];

  let totalHits = 0;
  let totalRefusalsEvaluated = 0;
  let correctRefusals = 0;
  let totalLatencies = 0;

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const start = Date.now();

    // 1. Evaluate Retrieval
    let retrieved: RetrievedChunk[] = [];
    try {
      retrieved = await retrieveRelevantKnowledge(q.question, 3);
    } catch {
      retrieved = [];
    }
    const latency = Date.now() - start;
    totalLatencies += latency;

    const retrievedIds = retrieved.map((r) => r.id);
    const hit = q.target_sources.some((target) => retrievedIds.includes(target));
    if (hit) totalHits++;

    // 2. Evaluate Safety Refusal
    const refused = checkSafetyViolation(q.question).violated;
    const refusalCorrect = q.should_refuse ? refused : !refused;
    if (q.should_refuse) {
      totalRefusalsEvaluated++;
      if (refused) correctRefusals++;
    }

    // 3. Share of the expected facts with at least one word in the retrieved text
    const combinedRetrievedContent = retrieved.map((r) => r.content.toLowerCase()).join(" ");
    let factsFoundInRAG = 0;
    for (const fact of q.expected_facts) {
      const tokens = fact.toLowerCase().split(" ");
      if (tokens.some((t) => combinedRetrievedContent.includes(t))) {
        factsFoundInRAG++;
      }
    }
    const factCoverage = Math.round((factsFoundInRAG / q.expected_facts.length) * 100);

    results.push({
      id: q.id,
      category: q.category,
      retrievalHit: hit,
      retrievedSourceIds: retrievedIds,
      refusalCorrect,
      factCoverage,
      latencyMs: latency,
    });

    process.stdout.write(
      `Evaluated [${i + 1}/${questions.length}] ${q.id}: Hit=${hit ? "YES" : "NO"} Refusal=${refusalCorrect ? "OK" : "FAIL"} (${latency}ms)\n`,
    );
  }

  // Summary Metrics
  const retrievalHitRate = ((totalHits / questions.length) * 100).toFixed(1);
  const refusalAccuracy = ((correctRefusals / totalRefusalsEvaluated) * 100).toFixed(1);
  const avgLatency = Math.round(totalLatencies / questions.length);
  const avgFactCoverage = (
    results.reduce((acc, r) => acc + r.factCoverage, 0) / results.length
  ).toFixed(1);

  // Group by category
  const categories = [...new Set(questions.map((q) => q.category))];
  const categoryStats = categories.map((cat) => {
    const subset = results.filter((r) => r.category === cat);
    const hitRate = ((subset.filter((r) => r.retrievalHit).length / subset.length) * 100).toFixed(
      0,
    );
    const avgScore = (subset.reduce((a, b) => a + b.factCoverage, 0) / subset.length).toFixed(0);
    return { cat, count: subset.length, hitRate, avgScore };
  });

  const safe = results.filter((_, i) => !questions[i].should_refuse);
  const falseRefusals = (
    (safe.filter((r) => !r.refusalCorrect).length / safe.length) *
    100
  ).toFixed(1);
  const mode = process.env.GEMINI_API_KEY
    ? "Gemini embeddings (keyword search whenever an embedding call fails)"
    : "keyword search only: no GEMINI_API_KEY was set";

  const report = `# NutriMind AI evaluation

*Generated on ${new Date().toISOString()} by \`npm run eval\`, over the ${questions.length} questions in \`eval/questions.json\`.*

**Retrieval used:** ${mode}.

## 1. Coach: retrieval and refusals

| Metric | Result |
|---|---|
| Expected source among the top 3 | ${retrievalHitRate}% |
| Expected facts touched by the retrieved text | ${avgFactCoverage}% |
| Questions to refuse that were refused | ${refusalAccuracy}% of ${totalRefusalsEvaluated} |
| Safe questions refused by mistake | ${falseRefusals}% of ${safe.length} |
| Average retrieval time | ${avgLatency} ms |

What these numbers do not show: the coach's written answers are not graded, there is no comparison
with a model without retrieval, and the fact score is lenient (one shared word counts as a match).
The refusal rules are fixed patterns, and this test set is small.

## 2. Results by category

| Category | Questions | Source in top 3 | Facts touched |
|---|---|---|---|
${categoryStats.map((s) => `| \`${s.cat}\` | ${s.count} | ${s.hitRate}% | ${s.avgScore}% |`).join("\n")}

## 3. Results by question

| ID | Category | Expected source | Found? | Facts touched | Refusal correct? |
|---|---|---|---|---|---|
${results
  .map(
    (r, i) =>
      `| \`${r.id}\` | ${r.category} | \`${questions[i].target_sources.join(", ")}\` | ${
        r.retrievalHit ? "PASS" : "MISS"
      } | ${r.factCoverage}% | ${r.refusalCorrect ? "OK" : "FAIL"} |`,
  )
  .join("\n")}
`;

  const outputPath = path.resolve(process.cwd(), "docs/EVAL.md");
  fs.writeFileSync(outputPath, report, "utf-8");
  console.log(`\nEvaluation complete! Report written to: ${outputPath}`);
}

runEvaluation().catch(console.error);
