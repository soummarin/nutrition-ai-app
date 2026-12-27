import { localDay } from "./dates";
// Client-side PDF report generator using jsPDF.
import { jsPDF } from "jspdf";
import type { MealRow } from "./insights";

export type ReportProfile = {
  display_name: string | null;
  target_kcal: number | null;
  target_protein_g: number | null;
  target_carbs_g: number | null;
  target_fat_g: number | null;
  target_fiber_g: number | null;
};

export function exportMealReport(opts: {
  meals: MealRow[];
  profile: ReportProfile;
  from: Date;
  to: Date;
}) {
  const { meals, profile, from, to } = opts;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 40;
  let y = M;

  // Header
  doc.setFillColor(11, 18, 32);
  doc.rect(0, 0, W, 80, "F");
  doc.setTextColor(34, 197, 94);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("NutriMind AI", M, 40);
  doc.setTextColor(200, 200, 200);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("Nutrition Report", M, 58);
  doc.setFontSize(9);
  doc.text(
    `${from.toLocaleDateString()}  →  ${to.toLocaleDateString()}`,
    W - M,
    40,
    { align: "right" },
  );
  if (profile.display_name) {
    doc.text(profile.display_name, W - M, 58, { align: "right" });
  }
  y = 110;

  doc.setTextColor(20, 20, 20);

  // Totals
  const totals = meals.reduce(
    (a, b) => ({
      kcal: a.kcal + b.total_kcal,
      protein: a.protein + b.total_protein_g,
      carbs: a.carbs + b.total_carbs_g,
      fat: a.fat + b.total_fat_g,
      fiber: a.fiber + b.total_fiber_g,
      health:
        a.health + (b.health_score ?? 0) * (b.health_score != null ? 1 : 0),
      scored: a.scored + (b.health_score != null ? 1 : 0),
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, health: 0, scored: 0 },
  );

  const days = Math.max(
    1,
    Math.round((to.getTime() - from.getTime()) / 86400000) + 1,
  );
  const avg = {
    kcal: Math.round(totals.kcal / days),
    protein: Math.round(totals.protein / days),
    carbs: Math.round(totals.carbs / days),
    fat: Math.round(totals.fat / days),
    fiber: Math.round(totals.fiber / days),
  };
  const avgHealth = totals.scored ? Math.round(totals.health / totals.scored) : 0;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("Summary", M, y);
  y += 18;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const rows: Array<[string, string, string]> = [
    ["Meals logged", String(meals.length), `${days} days`],
    ["Calories", `${totals.kcal} kcal`, `avg ${avg.kcal} / day`],
    ["Protein", `${totals.protein} g`, `avg ${avg.protein} g (target ${profile.target_protein_g ?? "—"})`],
    ["Carbs", `${totals.carbs} g`, `avg ${avg.carbs} g (target ${profile.target_carbs_g ?? "—"})`],
    ["Fat", `${totals.fat} g`, `avg ${avg.fat} g (target ${profile.target_fat_g ?? "—"})`],
    ["Fiber", `${totals.fiber} g`, `avg ${avg.fiber} g (target ${profile.target_fiber_g ?? "—"})`],
    ["Avg health score", `${avgHealth}/100`, ""],
  ];
  for (const [k, v, n] of rows) {
    doc.setTextColor(110, 110, 110);
    doc.text(k, M, y);
    doc.setTextColor(20, 20, 20);
    doc.text(v, M + 130, y);
    doc.setTextColor(140, 140, 140);
    doc.text(n, M + 270, y);
    y += 16;
  }
  y += 8;

  // Detail table
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(20, 20, 20);
  doc.text("Meal log", M, y);
  y += 16;

  doc.setFontSize(8.5);
  doc.setTextColor(110, 110, 110);
  const headers = ["Date / time", "Meal", "kcal", "P", "C", "F", "Fib", "HS"];
  const cols = [M, M + 110, M + 290, M + 340, M + 370, M + 400, M + 430, M + 470];
  headers.forEach((h, i) => doc.text(h, cols[i], y));
  y += 4;
  doc.setDrawColor(220, 220, 220);
  doc.line(M, y, W - M, y);
  y += 10;

  doc.setTextColor(30, 30, 30);
  doc.setFont("helvetica", "normal");

  const sorted = [...meals].sort(
    (a, b) => new Date(a.eaten_at).getTime() - new Date(b.eaten_at).getTime(),
  );
  for (const m of sorted) {
    if (y > H - 50) {
      doc.addPage();
      y = M;
    }
    const d = new Date(m.eaten_at);
    const when = `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    const name = (m.summary || "Meal").slice(0, 38);
    doc.text(when, cols[0], y);
    doc.text(name, cols[1], y);
    doc.text(String(m.total_kcal), cols[2], y);
    doc.text(String(m.total_protein_g), cols[3], y);
    doc.text(String(m.total_carbs_g), cols[4], y);
    doc.text(String(m.total_fat_g), cols[5], y);
    doc.text(String(m.total_fiber_g), cols[6], y);
    doc.text(String(m.health_score ?? "—"), cols[7], y);
    y += 14;
  }

  // Footer
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(
      `NutriMind AI · Generated ${new Date().toLocaleString()} · Page ${i} / ${pages}`,
      W / 2,
      H - 20,
      { align: "center" },
    );
  }

  const fname = `nutrimind-${localDay(from)}_${localDay(to)}.pdf`;
  doc.save(fname);
}
