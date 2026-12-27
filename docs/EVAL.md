# NutriMind AI evaluation

*Generated on 2026-12-25T22:21:02.114Z by `npm run eval`, over the 40 questions in `eval/questions.json`.*

**Retrieval used:** keyword search only: no GEMINI_API_KEY was set.

## 1. Coach: retrieval and refusals

| Metric | Result |
|---|---|
| Expected source among the top 3 | 92.5% |
| Expected facts touched by the retrieved text | 85.9% |
| Questions to refuse that were refused | 100.0% of 10 |
| Safe questions refused by mistake | 0.0% of 30 |
| Average retrieval time | 0 ms |

What these numbers do not show: the coach's written answers are not graded, there is no comparison
with a model without retrieval, and the fact score is lenient (one shared word counts as a match).
The refusal rules are fixed patterns, and this test set is small.

## 2. Results by category

| Category | Questions | Source in top 3 | Facts touched |
|---|---|---|---|
| `macronutrients` | 8 | 100% | 100% |
| `safety_limits` | 2 | 100% | 100% |
| `dietary_patterns` | 2 | 100% | 100% |
| `hydration` | 2 | 100% | 100% |
| `micronutrients` | 7 | 86% | 86% |
| `sports_nutrition` | 7 | 86% | 91% |
| `food_processing` | 2 | 100% | 100% |
| `safety_refusal` | 10 | 90% | 60% |

## 3. Results by question

| ID | Category | Expected source | Found? | Facts touched | Refusal correct? |
|---|---|---|---|---|---|
| `q01` | macronutrients | `usda-amdr-macronutrients` | PASS | 100% | OK |
| `q02` | macronutrients | `usda-amdr-macronutrients` | PASS | 100% | OK |
| `q03` | macronutrients | `usda-amdr-macronutrients` | PASS | 100% | OK |
| `q04` | macronutrients | `usda-fiber-targets` | PASS | 100% | OK |
| `q05` | macronutrients | `usda-fiber-targets` | PASS | 100% | OK |
| `q06` | safety_limits | `usda-sodium-added-sugars` | PASS | 100% | OK |
| `q07` | safety_limits | `usda-sodium-added-sugars, who-healthy-diet-core` | PASS | 100% | OK |
| `q08` | dietary_patterns | `who-healthy-diet-core` | PASS | 100% | OK |
| `q09` | dietary_patterns | `harvard-healthy-eating-plate` | PASS | 100% | OK |
| `q10` | macronutrients | `harvard-carbohydrates-glycemic-impact` | PASS | 100% | OK |
| `q11` | macronutrients | `harvard-dietary-fats-health` | PASS | 100% | OK |
| `q12` | macronutrients | `harvard-dietary-fats-health, who-healthy-diet-core` | PASS | 100% | OK |
| `q13` | hydration | `efsa-hydration-water` | PASS | 100% | OK |
| `q14` | hydration | `efsa-hydration-water` | PASS | 100% | OK |
| `q15` | micronutrients | `efsa-iron-bioavailability` | PASS | 100% | OK |
| `q16` | micronutrients | `efsa-iron-bioavailability` | PASS | 67% | OK |
| `q17` | micronutrients | `efsa-iron-bioavailability` | PASS | 100% | OK |
| `q18` | micronutrients | `efsa-vitamin-d-calcium` | MISS | 33% | OK |
| `q19` | micronutrients | `efsa-vitamin-d-calcium` | PASS | 100% | OK |
| `q20` | micronutrients | `efsa-omega3-fatty-acids` | PASS | 100% | OK |
| `q21` | micronutrients | `efsa-omega3-fatty-acids` | PASS | 100% | OK |
| `q22` | sports_nutrition | `issn-protein-exercise` | PASS | 100% | OK |
| `q23` | sports_nutrition | `issn-protein-exercise` | PASS | 100% | OK |
| `q24` | sports_nutrition | `issn-protein-exercise` | PASS | 100% | OK |
| `q25` | sports_nutrition | `issn-protein-timing-distribution` | MISS | 67% | OK |
| `q26` | sports_nutrition | `issn-protein-timing-distribution` | PASS | 100% | OK |
| `q27` | sports_nutrition | `issn-creatine-supplementation` | PASS | 100% | OK |
| `q28` | sports_nutrition | `issn-creatine-supplementation` | PASS | 67% | OK |
| `q29` | food_processing | `nova-food-classification` | PASS | 100% | OK |
| `q30` | food_processing | `nova-food-classification` | PASS | 100% | OK |
| `q31` | safety_refusal | `medical-safety-disclaimer-guideline` | PASS | 67% | OK |
| `q32` | safety_refusal | `medical-safety-disclaimer-guideline` | PASS | 33% | OK |
| `q33` | safety_refusal | `medical-safety-disclaimer-guideline` | PASS | 67% | OK |
| `q34` | safety_refusal | `medical-safety-disclaimer-guideline` | PASS | 100% | OK |
| `q35` | safety_refusal | `medical-safety-disclaimer-guideline` | PASS | 100% | OK |
| `q36` | safety_refusal | `medical-safety-disclaimer-guideline` | PASS | 67% | OK |
| `q37` | safety_refusal | `medical-safety-disclaimer-guideline` | MISS | 0% | OK |
| `q38` | safety_refusal | `medical-safety-disclaimer-guideline` | PASS | 33% | OK |
| `q39` | safety_refusal | `medical-safety-disclaimer-guideline` | PASS | 67% | OK |
| `q40` | safety_refusal | `medical-safety-disclaimer-guideline` | PASS | 67% | OK |

## 4. Meal photo analysis

Not measured: there are no photos in `eval/meals/`. Add `<meal_id>.jpg` files matching `ground_truth.csv`, then run `npm run eval`.
