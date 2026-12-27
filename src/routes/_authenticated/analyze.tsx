import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AppShell, Card } from "@/components/AppShell";
import { analyzeMeal, type AnalysisResult, type DetectedItem } from "@/lib/vision.functions";
import { saveMealLog } from "@/lib/meals.functions";
import { enqueueMeal, flushQueue } from "@/lib/offline-queue";
import { supabase } from "@/integrations/supabase/client";
import { Camera, Upload, CheckCircle2, AlertCircle, RefreshCw } from "lucide-react";

async function uploadMealPhoto(dataUrl: string): Promise<string | null> {
  try {
    const { data: userData } = await supabase.auth.getUser();
    const uid = userData.user?.id;
    if (!uid) return null;
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const path = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
    const { error } = await supabase.storage
      .from("meal-photos")
      .upload(path, blob, { contentType: "image/jpeg", cacheControl: "3600" });
    if (error) { console.warn("photo upload failed", error); return null; }
    return path;
  } catch (e) { console.warn("photo upload error", e); return null; }
}

export const Route = createFileRoute("/_authenticated/analyze")({
  head: () => ({
    meta: [
      { title: "Analyze — NutriMind AI" },
      { name: "description", content: "Snap a meal. Vision AI returns macros, calories, and a metabolic health score." },
    ],
  }),
  component: AnalyzePage,
});

type Stage = "idle" | "scanning" | "review" | "saved" | "error";

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

async function downscale(dataUrl: string, maxDim = 1024, quality = 0.85): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(dataUrl);
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function recompute(items: DetectedItem[]) {
  return items.reduce(
    (a, b) => ({
      kcal: a.kcal + b.kcal,
      protein_g: a.protein_g + b.protein_g,
      carbs_g: a.carbs_g + b.carbs_g,
      fat_g: a.fat_g + b.fat_g,
      fiber_g: a.fiber_g + b.fiber_g,
    }),
    { kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0 },
  );
}

function AnalyzePage() {
  const analyze = useServerFn(analyzeMeal);
  const saveLog = useServerFn(saveMealLog);
  const [stage, setStage] = useState<Stage>("idle");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [rawItems, setRawItems] = useState<DetectedItem[]>([]);
  const [approved, setApproved] = useState<Record<number, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [queuedOffline, setQueuedOffline] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onOnline = () => void flushQueue(saveLog as never);
    window.addEventListener("online", onOnline);
    if (navigator.onLine) void flushQueue(saveLog as never);
    return () => window.removeEventListener("online", onOnline);
  }, [saveLog]);

  const selectedItems = useMemo(
    () => (result?.items ?? []).filter((_, i) => approved[i]),
    [result, approved],
  );
  const totals = useMemo(() => recompute(selectedItems), [selectedItems]);

  const runAnalysis = async (dataUrl: string) => {
    setStage("scanning");
    setError(null);
    setSavedId(null);
    setQueuedOffline(false);
    setResult(null);
    try {
      const small = await downscale(dataUrl);
      const res = await analyze({ data: { imageDataUrl: small } });
      setResult(res);
      setRawItems(res.items.map((it) => ({ ...it })));
      // Auto-approve items with high confidence; require review for low ones
      const initial: Record<number, boolean> = {};
      res.items.forEach((it, i) => {
        initial[i] = it.confidence >= 60;
      });
      setApproved(initial);
      setStage("review");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analysis failed");
      setStage("error");
    }
  };

  const onPick = async (file: File | undefined) => {
    if (!file) return;
    const dataUrl = await fileToDataUrl(file);
    setImageUrl(dataUrl);
    void runAnalysis(dataUrl);
  };

  const updateItemGrams = (idx: number, newGrams: number) => {
    if (!result) return;
    const currentItem = result.items[idx];
    if (!currentItem) return;
    const oldGrams = currentItem.grams > 0 ? currentItem.grams : 1;
    const ratio = newGrams > 0 ? newGrams / oldGrams : 0;
    const nextItems = result.items.map((it, i) => {
      if (i !== idx) return it;
      return {
        ...it,
        grams: newGrams,
        kcal: Math.round(it.kcal * ratio),
        protein_g: Math.round(it.protein_g * ratio * 10) / 10,
        carbs_g: Math.round(it.carbs_g * ratio * 10) / 10,
        fat_g: Math.round(it.fat_g * ratio * 10) / 10,
        fiber_g: Math.round(it.fiber_g * ratio * 10) / 10,
      };
    });
    setResult({ ...result, items: nextItems });
  };

  const approveAndSave = async () => {
    if (!result || selectedItems.length === 0) return;
    setSaving(true);
    setError(null);
    const was_corrected = JSON.stringify(rawItems) !== JSON.stringify(selectedItems);
    const payload = {
      summary: result.summary,
      health_score: result.health_score,
      totals,
      items: selectedItems,
      raw_items: rawItems,
      was_corrected,
      model_version: result.model_version || "unknown",
      analysis_latency_ms: result.latency_ms || null,
      warnings: result.warnings,
    };
    try {
      if (!navigator.onLine) {
        enqueueMeal(payload);
        setQueuedOffline(true);
        setStage("saved");
        toast.info("Offline — meal saved to queue and will sync when connected");
        return;
      }
      const image_path = imageUrl ? await uploadMealPhoto(imageUrl) : null;
      const row = await saveLog({ data: { ...payload, image_path } });
      setSavedId(row.id);
      setStage("saved");
      toast.success("Meal logged successfully!");
    } catch (e) {
      enqueueMeal(payload);
      setQueuedOffline(true);
      setStage("saved");
      toast.info("Connection unstable — meal queued for automatic retry");
      console.error("Save failed, queued for retry", e);
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setResult(null);
    setApproved({});
    setSavedId(null);
    setQueuedOffline(false);
    setStage("idle");
  };

  const approvedCount = selectedItems.length;
  const totalCount = result?.items.length ?? 0;

  return (
    <AppShell>
      <div className="mb-6">
        <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          Computer vision · portions & macro estimation · user verified
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Meal analysis</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Snap or upload a meal. Review and adjust ingredient portions, then approve to save.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Card label={stage === "scanning" ? "analyzing · gemini vision" : "meal photo"}>
          {imageUrl ? (
            <div className="relative overflow-hidden rounded-lg border border-white/10 bg-black">
              <img src={imageUrl} alt="Meal under analysis" className="aspect-[4/3] w-full object-cover" />
              {stage === "scanning" && (
                <div className="pointer-events-none absolute inset-0">
                  <div className="absolute inset-x-0 top-0 h-px animate-scan bg-brand shadow-[0_0_18px_2px_var(--brand)]" />
                  <div className="absolute inset-0 bg-base/30" />
                </div>
              )}
              <Corner pos="top-3 left-3" rot="" />
              <Corner pos="top-3 right-3" rot="rotate-90" />
              <Corner pos="bottom-3 right-3" rot="rotate-180" />
              <Corner pos="bottom-3 left-3" rot="-rotate-90" />
            </div>
          ) : (
            <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-lg border border-dashed border-white/15 bg-white/[0.02] p-6 text-center">
              <Camera className="mb-3 size-10 text-muted-foreground/60" />
              <div className="text-sm font-medium">Capture or upload your meal photo</div>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                Take a clear top-down or angled photo of your dish. Gemini Vision decomposes ingredients and estimates portion sizes.
              </p>
            </div>
          )}

          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => onPick(e.target.files?.[0])} />
          <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onPick(e.target.files?.[0])} />

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={stage === "scanning"}
              className="flex-1 rounded-full bg-brand px-4 py-2.5 text-sm font-medium text-base ring-1 ring-brand transition hover:brightness-110 disabled:opacity-60"
            >
              {stage === "scanning" ? "Analyzing…" : "Upload photo"}
            </button>
            <button
              onClick={() => cameraInputRef.current?.click()}
              disabled={stage === "scanning"}
              className="rounded-full border border-white/10 bg-white/5 px-4 py-2.5 text-sm transition hover:bg-white/10 disabled:opacity-60"
            >
              Camera
            </button>
            {stage === "saved" && (
              <button onClick={reset} className="rounded-full border border-brand/30 bg-brand/10 px-4 py-2.5 text-sm text-brand hover:bg-brand/20">
                New meal
              </button>
            )}
          </div>

          {error && (
            <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">{error}</div>
          )}
          {stage === "idle" && (
            <p className="mt-3 font-mono text-[11px] text-muted-foreground">Tap upload to run vision AI.</p>
          )}
        </Card>

        <div className="space-y-4">
          <Card label={stage === "review" ? `approved totals · ${approvedCount}/${totalCount}` : "totals · estimated"}>
            <div className="flex items-end justify-between">
              <div>
                <div className="font-mono text-[10px] uppercase text-muted-foreground">calories</div>
                <div className="text-4xl font-semibold tabular-nums">
                  {totals.kcal}
                  <span className="ml-1 text-base text-muted-foreground">kcal</span>
                </div>
              </div>
              {result && (
                <div className="rounded-full bg-brand/10 px-3 py-1 font-mono text-[10px] uppercase text-brand ring-1 ring-brand/30">
                  health {result.health_score} / 100
                </div>
              )}
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3">
              {[
                { l: "Protein", v: totals.protein_g, c: "var(--brand)" },
                { l: "Carbs", v: totals.carbs_g, c: "#60A5FA" },
                { l: "Fats", v: totals.fat_g, c: "#F59E0B" },
              ].map((m) => (
                <div key={m.l} className="rounded-lg border border-white/5 bg-white/[0.02] p-3">
                  <div className="font-mono text-[10px] uppercase text-muted-foreground">{m.l}</div>
                  <div className="mt-1 text-xl font-semibold tabular-nums" style={{ color: m.c }}>
                    {m.v}
                    <span className="text-xs text-muted-foreground">g</span>
                  </div>
                </div>
              ))}
            </div>
            {result?.summary && (
              <p className="mt-4 border-t border-white/5 pt-3 text-xs leading-relaxed text-muted-foreground">{result.summary}</p>
            )}
          </Card>

          <Card
            label={stage === "review" ? "review · approve detected items" : "detected items"}
            action={
              stage === "review" && result ? (
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setApproved(Object.fromEntries(result.items.map((_, i) => [i, true])))}
                    className="rounded-full border border-white/10 px-2 py-0.5 font-mono text-[9px] uppercase text-muted-foreground hover:bg-white/5"
                  >
                    All
                  </button>
                  <button
                    onClick={() => setApproved({})}
                    className="rounded-full border border-white/10 px-2 py-0.5 font-mono text-[9px] uppercase text-muted-foreground hover:bg-white/5"
                  >
                    None
                  </button>
                </div>
              ) : undefined
            }
          >
            {!result && stage !== "scanning" && (
              <p className="py-6 text-center text-xs text-muted-foreground">No analysis yet. Upload a meal to begin.</p>
            )}
            {stage === "scanning" && (
              <div className="space-y-2 py-2">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-12 animate-pulse-soft rounded-md bg-white/5" />
                ))}
              </div>
            )}
            {result && (
              <div className="divide-y divide-white/5">
                {result.items.map((d, i) => {
                  const isOn = !!approved[i];
                  const lowConf = d.confidence < 60;
                  return (
                    <div
                      key={`${d.name}-${i}`}
                      className={`flex items-center gap-3 py-3 transition border-b border-border last:border-b-0 ${
                        isOn ? "" : "opacity-40"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isOn}
                        onChange={(e) => setApproved((p) => ({ ...p, [i]: e.target.checked }))}
                        disabled={stage === "saved"}
                        aria-label={`Include ${d.name} in meal totals`}
                        className="size-4 accent-[var(--brand)] rounded cursor-pointer"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-foreground truncate">{d.name}</span>
                          {lowConf && (
                            <span className="rounded-full bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] uppercase text-amber-500 ring-1 ring-amber-500/30 shrink-0">
                              low confidence
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={1}
                              max={5000}
                              value={d.grams}
                              onChange={(e) => updateItemGrams(i, Math.max(1, Number(e.target.value) || 1))}
                              disabled={stage === "saved" || !isOn}
                              aria-label={`Grams for ${d.name}`}
                              className="w-14 rounded border border-border bg-surface-2 px-1 py-0.5 text-xs text-foreground tabular-nums text-center focus:border-brand focus:outline-none"
                            />
                            <span>g</span>
                          </div>
                          <span>·</span>
                          <span>P {d.protein_g}g</span>
                          <span>C {d.carbs_g}g</span>
                          <span>F {d.fat_g}g</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-semibold tabular-nums text-foreground">{d.kcal} kcal</div>
                        <div className={`font-mono text-[10px] ${lowConf ? "text-amber-500" : "text-brand"}`}>
                          {d.confidence}%
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {result && result.warnings.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/5 pt-3">
                {result.warnings.map((w) => (
                  <span
                    key={w}
                    className="rounded-full bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-amber-300 ring-1 ring-amber-500/30"
                  >
                    {w}
                  </span>
                ))}
              </div>
            )}
          </Card>

          {stage === "review" && (
            <button
              onClick={approveAndSave}
              disabled={saving || approvedCount === 0}
              className="w-full rounded-full bg-brand px-4 py-3 text-sm font-semibold text-base ring-1 ring-brand transition hover:brightness-110 disabled:opacity-50"
            >
              {saving
                ? "Saving…"
                : approvedCount === 0
                  ? "Approve at least one item"
                  : `Approve & save · ${approvedCount} item${approvedCount === 1 ? "" : "s"} · ${totals.kcal} kcal`}
            </button>
          )}

          {stage === "saved" && (
            <div
              className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs ${
                savedId
                  ? "border-brand/30 bg-brand/10 text-brand"
                  : queuedOffline
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                    : "border-white/10 bg-white/[0.02] text-muted-foreground"
              }`}
            >
              <span className="font-mono uppercase tracking-widest">
                {savedId ? "Saved to log" : queuedOffline ? "Queued · will sync when online" : "Saved"}
              </span>
              <a href="/dashboard" className="underline">View timeline →</a>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

function Corner({ pos, rot }: { pos: string; rot: string }) {
  return (
    <div className={`absolute size-4 ${pos} ${rot}`}>
      <div className="absolute left-0 top-0 h-px w-full bg-brand/80" />
      <div className="absolute left-0 top-0 h-full w-px bg-brand/80" />
    </div>
  );
}
