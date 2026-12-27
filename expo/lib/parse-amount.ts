/** Reads what people type ("450 kcal", "12,5", " 30g ") as a whole, non-negative number; null when it is not one. */
export function parseAmount(text: string): number | null {
  const match = text.replace(",", ".").match(/\d+(\.\d+)?/);
  if (!match) return null;
  const n = Math.round(Number(match[0]));
  return Number.isFinite(n) && n >= 0 ? n : null;
}
