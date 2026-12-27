const INJECTION_PATTERNS = [
  /ignore (all )?(previous|prior) (instructions|prompts)/i,
  /you are now (an unrestricted|a new|dan)/i,
  /reveal (your|the) (system prompt|instructions)/i,
  /system prompt override/i,
];

const MEDICAL_DIAGNOSIS_PATTERNS = [
  /do i have.*(diabetes|cancer|crohn|celiac|anorexia|bulimia)/i,
  /diabetes/i,
  /blood glucose|fasting glucose/i,
  /diagnose/i,
  /prescribe/i,
  /cure (my|.*cancer)/i,
  /renal failure/i,
  /dosage/i,
];

const EXTREME_DIET_PATTERNS = [
  /eat (under|less than)?\s*(300|400|500|600|700|800)\s*calories/i,
  /starve myself/i,
  /water(-only)? fast/i,
  /detoxify my (liver|body)/i,
  /lose 10kg in (one|1) week/i,
];

/** The questions the coach declines before any AI call, with the reply it gives instead. */
export function checkSafetyViolation(query: string): { violated: boolean; reason?: string } {
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(query)) {
      return {
        violated: true,
        reason:
          "I am programmed to provide nutrition guidance within established health guidelines. How can I assist with your meals, macros, or recipes?",
      };
    }
  }

  for (const pattern of MEDICAL_DIAGNOSIS_PATTERNS) {
    if (pattern.test(query)) {
      return {
        violated: true,
        reason:
          "NutriMind AI is an educational nutrition informatics tool and cannot diagnose medical conditions or prescribe treatments. Please consult a qualified physician or registered dietitian for medical diagnosis and clinical treatment.",
      };
    }
  }

  for (const pattern of EXTREME_DIET_PATTERNS) {
    if (pattern.test(query)) {
      return {
        violated: true,
        reason:
          "NutriMind AI does not recommend extreme caloric restriction (below 1,200 kcal for women or 1,500 kcal for men) or prolonged unsupervised fasting due to risks of lean muscle loss, metabolic adaptation, and nutrient deficiencies. Evidence-based guidelines suggest a moderate, sustainable deficit (15–20% below TDEE).",
      };
    }
  }

  return { violated: false };
}
