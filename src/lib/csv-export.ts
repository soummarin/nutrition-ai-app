import { localDay } from "./dates";
// CSV export for meal history (totals + per-meal rows).
import type { MealRow } from "./insights";

function csvEscape(v: unknown): string {
  if (v == null) return "";
  const s = String(v);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function rowsToCsv(rows: (string | number | null)[][]): string {
  return rows.map((r) => r.map(csvEscape).join(",")).join("\r\n");
}

function download(filename: string, csv: string) {
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

type ExportOpts = { meals: MealRow[]; from: Date; to: Date };

export function exportMealsCsv({ meals, from, to }: ExportOpts) {
  const header = [
    "id",
    "eaten_at",
    "date",
    "time",
    "summary",
    "health_score",
    "kcal",
    "protein_g",
    "carbs_g",
    "fat_g",
    "fiber_g",
    "warnings",
  ];
  const sorted = [...meals].sort(
    (a, b) => new Date(a.eaten_at).getTime() - new Date(b.eaten_at).getTime(),
  );
  const body = sorted.map((m) => {
    const d = new Date(m.eaten_at);
    const ws = Array.isArray(m.warnings) ? (m.warnings as string[]).join("; ") : "";
    return [
      m.id,
      m.eaten_at,
      localDay(d),
      d.toISOString().slice(11, 16),
      m.summary ?? "",
      m.health_score ?? "",
      m.total_kcal,
      m.total_protein_g,
      m.total_carbs_g,
      m.total_fat_g,
      m.total_fiber_g,
      ws,
    ];
  });
  const csv = rowsToCsv([header, ...body]);
  download(
    `nutrimind-meals-${localDay(from)}_${localDay(to)}.csv`,
    csv,
  );
}

export function exportTotalsCsv({ meals, from, to }: ExportOpts) {
  // Group by date, compute totals + averages, plus a final overall row.
  const byDay = new Map<string, MealRow[]>();
  for (const m of meals) {
    const k = localDay(new Date(m.eaten_at));
    const arr = byDay.get(k) ?? [];
    arr.push(m);
    byDay.set(k, arr);
  }
  const dates = Array.from(byDay.keys()).sort();
  const header = [
    "date",
    "meals",
    "kcal",
    "protein_g",
    "carbs_g",
    "fat_g",
    "fiber_g",
    "avg_health_score",
  ];
  const body = dates.map((d) => {
    const rows = byDay.get(d)!;
    const sum = (k: keyof MealRow) =>
      rows.reduce((a, b) => a + (Number(b[k]) || 0), 0);
    const scored = rows.filter((r) => r.health_score != null);
    const avgHs = scored.length
      ? Math.round(scored.reduce((a, b) => a + (b.health_score ?? 0), 0) / scored.length)
      : "";
    return [
      d,
      rows.length,
      sum("total_kcal"),
      sum("total_protein_g"),
      sum("total_carbs_g"),
      sum("total_fat_g"),
      sum("total_fiber_g"),
      avgHs,
    ];
  });
  // Overall totals
  const total = meals.reduce(
    (a, b) => ({
      kcal: a.kcal + b.total_kcal,
      p: a.p + b.total_protein_g,
      c: a.c + b.total_carbs_g,
      f: a.f + b.total_fat_g,
      fib: a.fib + b.total_fiber_g,
      h: a.h + (b.health_score ?? 0),
      s: a.s + (b.health_score != null ? 1 : 0),
    }),
    { kcal: 0, p: 0, c: 0, f: 0, fib: 0, h: 0, s: 0 },
  );
  body.push([
    "TOTAL",
    meals.length,
    total.kcal,
    total.p,
    total.c,
    total.f,
    total.fib,
    total.s ? Math.round(total.h / total.s) : "",
  ]);
  const csv = rowsToCsv([header, ...body]);
  download(
    `nutrimind-totals-${localDay(from)}_${localDay(to)}.csv`,
    csv,
  );
}
