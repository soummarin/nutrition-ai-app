/**
 * NutriMind AI — meal photo evaluation
 * Sends each photo eval/meals/<meal_id>.jpg (or .png, .webp) to the same analysis the app uses,
 * compares it with eval/meals/ground_truth.csv, and adds the result to docs/EVAL.md.
 * Without photos or without GEMINI_API_KEY it says so and reports no figure.
 */

import fs from "node:fs";
import path from "node:path";
import { analyzePhoto } from "../src/lib/vision.server";

interface GroundTruthMeal {
  meal_id: string;
  dish_name: string;
  ingredients: string[];
  total_grams: number;
  total_kcal: number;
}

const MEALS_DIR = path.resolve(process.cwd(), "eval/meals");
const REPORT = path.resolve(process.cwd(), "docs/EVAL.md");
const PHOTO_TYPES = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

function parseCSV(content: string): GroundTruthMeal[] {
  const lines = content.trim().split("\n");
  const headers = lines[0].split(",");
  const meals: GroundTruthMeal[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    // Simple CSV parser handling quotes
    const regex = /(?:^|,)("(?:[^"]|"")*"|[^,]*)/g;
    const matches: string[] = [];
    let match: RegExpExecArray | null;
    while ((match = regex.exec(line)) !== null) {
      if (match.index === regex.lastIndex) regex.lastIndex++;
      matches.push(match[1].replace(/^"|"$/g, "").replace(/""/g, '"'));
    }

    if (matches.length >= 5) {
      meals.push({
        meal_id: matches[0].trim(),
        dish_name: matches[1].trim(),
        ingredients: matches[2].split(";").map((s) => s.trim().toLowerCase()),
        total_grams: parseInt(matches[3].trim(), 10),
        total_kcal: parseInt(matches[4].trim(), 10),
      });
    }
  }
  return meals;
}

function matchIngredient(predicted: string, truthList: string[]): boolean {
  const pNorm = predicted.toLowerCase();
  return truthList.some((t) => {
    const tNorm = t.toLowerCase();
    return tNorm.includes(pNorm) || pNorm.includes(tNorm);
  });
}

function findPhoto(mealId: string) {
  for (const [ext, mimeType] of Object.entries(PHOTO_TYPES)) {
    const file = path.join(MEALS_DIR, `${mealId}.${ext}`);
    if (fs.existsSync(file)) return { file, mimeType };
  }
  return null;
}

async function measure(meals: GroundTruthMeal[]): Promise<string> {
  const withPhoto = meals.flatMap((meal) => {
    const photo = findPhoto(meal.meal_id);
    return photo ? [{ meal, photo }] : [];
  });
  if (withPhoto.length === 0) {
    return "Not measured: there are no photos in `eval/meals/`. Add `<meal_id>.jpg` files matching `ground_truth.csv`, then run `npm run eval`.";
  }
  if (!process.env.GEMINI_API_KEY) return "Not measured: no `GEMINI_API_KEY` was set for this run.";

  let found = 0;
  let predicted = 0;
  let recalled = 0;
  let expected = 0;
  let kcalError = 0;
  let pctError = 0;
  const rows: string[] = [];

  for (const { meal, photo } of withPhoto) {
    const result = await analyzePhoto(
      photo.mimeType,
      fs.readFileSync(photo.file).toString("base64"),
    );
    const names = result.items.map((i) => i.name);
    const kcal = Math.round(result.totals.kcal);
    const correct = names.filter((n) => matchIngredient(n, meal.ingredients)).length;
    const seen = meal.ingredients.filter((t) => matchIngredient(t, names)).length;
    const error = Math.abs(kcal - meal.total_kcal);
    found += correct;
    predicted += names.length;
    recalled += seen;
    expected += meal.ingredients.length;
    kcalError += error;
    pctError += (error / meal.total_kcal) * 100;
    rows.push(
      `| \`${meal.meal_id}\` | ${meal.dish_name} | ${meal.total_kcal} | ${kcal} | ${correct}/${names.length} | ${seen}/${meal.ingredients.length} |`,
    );
  }

  const n = withPhoto.length;
  return `Measured on ${n} of ${meals.length} labelled meals.

| Metric | Result |
|---|---|
| Ingredient precision | ${((found / Math.max(1, predicted)) * 100).toFixed(1)}% |
| Ingredient recall | ${((recalled / expected) * 100).toFixed(1)}% |
| Mean calorie error | ${Math.round(kcalError / n)} kcal (${(pctError / n).toFixed(1)}%) |

| Meal | Dish | True kcal | Estimated kcal | Correct items | Ingredients found |
|---|---|---|---|---|---|
${rows.join("\n")}`;
}

async function run() {
  const meals = parseCSV(fs.readFileSync(path.join(MEALS_DIR, "ground_truth.csv"), "utf-8"));
  const section = await measure(meals);
  fs.appendFileSync(REPORT, `\n## 4. Meal photo analysis\n\n${section}\n`);
  console.log(`Meal photos: ${section.split("\n")[0]}`);
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
