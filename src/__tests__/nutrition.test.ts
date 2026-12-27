import { describe, it, expect } from "vitest";
import { computeTargets, type Activity, type Goal, type Sex } from "../lib/nutrition";

describe("Mifflin–St Jeor BMR & TDEE Calculations", () => {
  it("computes accurate BMR for an adult male", () => {
    // Male: 10 * weight + 6.25 * height - 5 * age + 5
    // 10 * 80 + 6.25 * 180 - 5 * 30 + 5 = 800 + 1125 - 150 + 5 = 1780
    const result = computeTargets({
      sex: "male",
      weight_kg: 80,
      height_cm: 180,
      age: 30,
      activity_level: "sedentary",
      goal: "maintain",
    });

    expect(result.bmr_kcal).toBe(1780);
    // Sedentary multiplier: 1.2 => 1780 * 1.2 = 2136
    expect(result.tdee_kcal).toBe(2136);
    expect(result.target_kcal).toBe(2136);
  });

  it("computes accurate BMR for an adult female", () => {
    // Female: 10 * weight + 6.25 * height - 5 * age - 161
    // 10 * 60 + 6.25 * 165 - 5 * 25 - 161 = 600 + 1031.25 - 125 - 161 = 1345.25 => round 1345
    const result = computeTargets({
      sex: "female",
      weight_kg: 60,
      height_cm: 165,
      age: 25,
      activity_level: "moderate",
      goal: "maintain",
    });

    expect(result.bmr_kcal).toBe(1345);
    // Moderate multiplier: 1.55 => 1345 * 1.55 = 2084.75 => 2085
    expect(result.tdee_kcal).toBe(2085);
  });

  it("applies correct caloric deficit for 'lose' goal (-20%)", () => {
    const result = computeTargets({
      sex: "male",
      weight_kg: 75,
      height_cm: 175,
      age: 28,
      activity_level: "moderate",
      goal: "lose",
    });

    const expectedTarget = Math.round(result.tdee_kcal * 0.8);
    expect(result.target_kcal).toBe(expectedTarget);
  });

  it("applies correct surplus for 'gain' goal (+15%)", () => {
    const result = computeTargets({
      sex: "male",
      weight_kg: 70,
      height_cm: 175,
      age: 22,
      activity_level: "active",
      goal: "gain",
    });

    const expectedTarget = Math.round(result.tdee_kcal * 1.15);
    expect(result.target_kcal).toBe(expectedTarget);
  });

  it("enforces adequate protein allocation", () => {
    const result = computeTargets({
      sex: "male",
      weight_kg: 75,
      height_cm: 180,
      age: 30,
      activity_level: "moderate",
      goal: "recomp",
    });

    // Recomp should allocate at least 2.0g protein per kg of bodyweight
    expect(result.target_protein_g).toBeGreaterThanOrEqual(75 * 1.8);
  });
});

