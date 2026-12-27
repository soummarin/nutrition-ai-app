import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import React, { useState, Suspense } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { AppShell, Card } from "@/components/AppShell";
import { SkeletonList } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/EmptyState";
import { searchFoods, lookupBarcode, type FoodHit } from "@/lib/food-search.functions";
import { saveMealLog } from "@/lib/meals.functions";

// Lazy-load heavy barcode scanner (~970kB ZXing bundle)
const BarcodeScanner = React.lazy(() =>
  import("@/components/BarcodeScanner").then((m) => ({ default: m.BarcodeScanner }))
);

export const Route = createFileRoute("/_authenticated/search")({
  head: () => ({
    meta: [
      { title: "Food search — NutriMind AI" },
      { name: "description", content: "Search foods by name or barcode via Open Food Facts and log them instantly." },
    ],
  }),
  component: SearchPage,
});

function scale(hit: FoodHit, grams: number) {
  const f = grams / 100;
  return {
    kcal: Math.round(hit.kcal_100g * f),
    protein_g: Math.round(hit.protein_100g * f),
    carbs_g: Math.round(hit.carbs_100g * f),
    fat_g: Math.round(hit.fat_100g * f),
    fiber_g: Math.round(hit.fiber_100g * f),
  };
}

function SearchPage() {
  const { t } = useTranslation();
  const runSearch = useServerFn(searchFoods);
  const runBarcode = useServerFn(lookupBarcode);
  const save = useServerFn(saveMealLog);

  const [q, setQ] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<FoodHit[]>([]);
  const [selected, setSelected] = useState<FoodHit | null>(null);
  const [grams, setGrams] = useState(100);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [scanOpen, setScanOpen] = useState(false);

  const runBarcodeLookup = async (raw: string) => {
    const clean = raw.replace(/\D/g, "");
    if (!/^\d{6,14}$/.test(clean)) { setError("Enter a valid 6–14 digit barcode."); return; }
    setLoading(true); setError(null); setSavedMsg(null);
    try {
      const hit = await runBarcode({ data: { barcode: clean } });
      if (!hit) { setError(t("search.notFound")); setResults([]); setSelected(null); }
      else { setResults([hit]); setSelected(hit); }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lookup failed");
    } finally { setLoading(false); }
  };

  const doSearch = async () => {
    if (!q.trim()) return;
    setLoading(true); setError(null); setSavedMsg(null);
    try {
      const hits = await runSearch({ data: { query: q.trim() } });
      setResults(hits);
      setSelected(hits[0] ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search failed");
    } finally { setLoading(false); }
  };

  const doBarcode = () => runBarcodeLookup(code);

  const saveAsMeal = async () => {
    if (!selected) return;
    const s = scale(selected, grams);
    const label = selected.brand ? `${selected.name} · ${selected.brand}` : selected.name;
    try {
      await save({
        data: {
          summary: `${label} · ${grams}g`,
          health_score: 60,
          totals: { ...s },
          items: [{
            name: label, grams, ...s, confidence: 90,
          }],
          warnings: [],
        },
      });
      setSavedMsg(t("search.saved"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    }
  };

  const totals = selected ? scale(selected, grams) : null;

  return (
    <AppShell>
      <div className="mb-6">
        <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          open food facts · manual & barcode
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">{t("search.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("search.subtitle")}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Card label="query">
          <div className="flex gap-2">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && doSearch()}
              placeholder={t("search.placeholder")}
              className="flex-1 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm focus:border-brand/40 focus:outline-none"
            />
            <button
              onClick={doSearch}
              disabled={loading || !q.trim()}
              className="rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-base ring-1 ring-brand disabled:opacity-50"
            >
              {t("common.search")}
            </button>
          </div>

          <div className="mt-3 flex gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              onKeyDown={(e) => e.key === "Enter" && doBarcode()}
              inputMode="numeric"
              placeholder={t("search.barcodePlaceholder")}
              className="flex-1 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2.5 font-mono text-sm focus:border-brand/40 focus:outline-none"
            />
            <button
              onClick={() => { setError(null); setScanOpen(true); }}
              className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand/10 px-3 py-2.5 text-xs font-semibold text-brand hover:bg-brand/20"
              aria-label="Scan barcode with camera"
              title="Scan with camera"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
                <path d="M7 7v10M11 7v10M15 7v10M19 7v10" />
              </svg>
              Scan
            </button>
            <button
              onClick={doBarcode}
              disabled={loading || !code}
              className="rounded-full border border-white/10 bg-white/5 px-4 py-2.5 text-sm hover:bg-white/10 disabled:opacity-50"
            >
              {t("search.scan")}
            </button>
          </div>

          <Suspense fallback={null}>
            {scanOpen && (
              <BarcodeScanner
                open={scanOpen}
                onClose={() => setScanOpen(false)}
                onDetected={(c) => {
                  setScanOpen(false);
                  setCode(c);
                  runBarcodeLookup(c);
                }}
              />
            )}
          </Suspense>

          {error && (
            <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 p-2 text-xs text-red-300">{error}</div>
          )}

          <div className="mt-4 max-h-[55vh] overflow-y-auto divide-y divide-white/5">
            {results.length === 0 && !loading && (
              <p className="py-6 text-center text-xs text-muted-foreground">{t("search.empty")}</p>
            )}
            {results.map((r) => {
              const isSel = selected?.id === r.id;
              return (
                <button
                  key={r.id}
                  onClick={() => setSelected(r)}
                  className={`flex w-full items-center gap-3 py-2.5 text-left transition ${isSel ? "" : "opacity-80 hover:opacity-100"}`}
                >
                  {r.image ? (
                    <img src={r.image} alt="" loading="lazy" className="size-10 rounded-md object-cover ring-1 ring-white/10" />
                  ) : (
                    <div className="grid size-10 place-items-center rounded-md bg-white/5 font-mono text-[10px] text-muted-foreground">
                      {r.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{r.name}</div>
                    <div className="truncate font-mono text-[11px] text-muted-foreground">
                      {r.brand ?? ""}{r.brand ? " · " : ""}{Math.round(r.kcal_100g)} kcal/100g · P{Math.round(r.protein_100g)} C{Math.round(r.carbs_100g)} F{Math.round(r.fat_100g)}
                    </div>
                  </div>
                  {isSel && <span className="size-2 rounded-full bg-brand" />}
                </button>
              );
            })}
          </div>
        </Card>

        <Card label={selected ? "portion · totals" : "selection"}>
          {!selected ? (
            <p className="py-10 text-center text-xs text-muted-foreground">Pick a food to see totals.</p>
          ) : (
            <>
              <div className="text-sm font-semibold">{selected.name}</div>
              {selected.brand && <div className="font-mono text-[11px] text-muted-foreground">{selected.brand}</div>}
              {selected.barcode && <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">#{selected.barcode}</div>}

              <label className="mt-4 block">
                <div className="mb-1 font-mono text-[9px] uppercase tracking-widest text-muted-foreground">{t("search.grams")}</div>
                <input
                  type="number"
                  min={1}
                  max={2000}
                  value={grams}
                  onChange={(e) => setGrams(Math.max(1, Math.min(2000, Number(e.target.value) || 0)))}
                  className="w-full rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-sm"
                />
              </label>

              {totals && (
                <div className="mt-4 rounded-lg border border-white/5 bg-white/[0.02] p-3">
                  <div className="text-2xl font-semibold tabular-nums">
                    {totals.kcal}<span className="ml-1 text-sm text-muted-foreground">kcal</span>
                  </div>
                  <div className="mt-2 grid grid-cols-4 gap-2 text-center font-mono text-[11px]">
                    <div><div className="text-muted-foreground">P</div><div>{totals.protein_g}g</div></div>
                    <div><div className="text-muted-foreground">C</div><div>{totals.carbs_g}g</div></div>
                    <div><div className="text-muted-foreground">F</div><div>{totals.fat_g}g</div></div>
                    <div><div className="text-muted-foreground">Fib</div><div>{totals.fiber_g}g</div></div>
                  </div>
                </div>
              )}

              <button
                onClick={saveAsMeal}
                className="mt-4 w-full rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-base ring-1 ring-brand hover:brightness-110"
              >
                {t("search.add")}
              </button>
              {savedMsg && (
                <div className="mt-3 rounded-lg border border-brand/30 bg-brand/10 p-2 text-center text-xs text-brand">{savedMsg}</div>
              )}
            </>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
