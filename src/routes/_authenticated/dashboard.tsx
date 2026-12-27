import { localDay } from "@/lib/dates";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useEffect, useMemo, useState, Suspense } from "react";
import { toast } from "sonner";
import { AppShell, Card } from "@/components/AppShell";
import { SkeletonCard, SkeletonList } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/EmptyState";
import { getMyProfile } from "@/lib/profile.functions";
import {
  listMyMeals,
  listMealsRange,
  saveMealLog,
  updateMealLog,
  deleteMealLog,
} from "@/lib/meals.functions";
import { computeInsights, loggingStreak, type MealRow } from "@/lib/insights";
import { readCache, writeCache } from "@/lib/offline-cache";
import { EditMealDialog, type EditableMeal } from "@/components/EditMealDialog";
import {
  flushQueue,
  getSyncStatus,
  queueLength,
  subscribeQueue,
} from "@/lib/offline-queue";
import { listMyWater } from "@/lib/water.functions";
import { computeBadges, type WaterRow } from "@/lib/badges";
import { WaterCard } from "@/components/WaterCard";
import { BadgesStrip } from "@/components/BadgesStrip";
import { QuotaCard } from "@/components/QuotaCard";
import { MacroAdjustCard } from "@/components/MacroAdjustCard";
import { signMealPhotos } from "@/lib/meal-photos.functions";

// Lazy load heavy chart bundle (Recharts ~500kB)
const CalorieTrendChart = React.lazy(() =>
  import("@/components/MealCharts").then((m) => ({ default: m.CalorieTrendChart }))
);
const HealthScoreTrendChart = React.lazy(() =>
  import("@/components/MealCharts").then((m) => ({ default: m.HealthScoreTrendChart }))
);
const MacroBalanceChart = React.lazy(() =>
  import("@/components/MealCharts").then((m) => ({ default: m.MacroBalanceChart }))
);

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — NutriMind AI" },
      { name: "description", content: "Daily nutrition overview: calories, macros, and live meal history." },
    ],
  }),
  component: DashboardPage,
  errorComponent: ({ error, reset }) => (
    <AppShell>
      <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 rounded-2xl border border-destructive/25 bg-surface p-8 text-center">
        <h2 className="text-base font-semibold text-foreground">Dashboard could not load</h2>
        <p className="max-w-md text-xs text-muted-foreground">
          {error instanceof Error ? error.message : "Something went wrong."}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-2 rounded-md bg-brand px-4 py-2 text-xs font-medium text-primary-foreground transition hover:brightness-110"
        >
          Try again
        </button>
      </div>
    </AppShell>
  ),
});

type MealKind = "all" | "breakfast" | "lunch" | "dinner" | "snack";

function classifyMealTime(d: Date): Exclude<MealKind, "all"> {
  const h = d.getHours();
  if (h < 11) return "breakfast";
  if (h < 15) return "lunch";
  if (h < 21) return "dinner";
  return "snack";
}

function DashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const profileFn = useServerFn(getMyProfile);
  const mealsFn = useServerFn(listMyMeals);
  const rangeFn = useServerFn(listMealsRange);
  const saveFn = useServerFn(saveMealLog);
  const updateFn = useServerFn(updateMealLog);
  const deleteFn = useServerFn(deleteMealLog);
  const waterFn = useServerFn(listMyWater);


  // Filters
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date(today);
    d.setDate(d.getDate() - 6);
    return localDay(d);
  });
  const [toDate, setToDate] = useState(() => localDay(today));
  const [mealKind, setMealKind] = useState<MealKind>("all");
  const [minHealth, setMinHealth] = useState(0);
  const [search, setSearch] = useState("");

  const profileQ = useQuery({
    queryKey: ["profile"],
    queryFn: () => profileFn(),
    initialData: () => readCache<Awaited<ReturnType<typeof getMyProfile>>>("profile"),
  });
  const mealsQ = useQuery({
    queryKey: ["meals"],
    queryFn: () => mealsFn(),
    initialData: () => readCache<MealRow[]>("meals"),
  });
  const waterQ = useQuery({
    queryKey: ["water"],
    queryFn: () => waterFn() as Promise<WaterRow[]>,
    initialData: () => readCache<WaterRow[]>("water"),
  });

  // Date-range query (only if range differs from default 7-day)
  const rangeKey = `${fromDate}_${toDate}`;
  const rangeQ = useQuery({
    queryKey: ["meals-range", rangeKey],
    queryFn: () => {
      const from = new Date(fromDate + "T00:00:00").toISOString();
      const to = new Date(toDate + "T23:59:59").toISOString();
      return rangeFn({ data: { from, to } });
    },
    initialData: () => readCache<MealRow[]>(`meals-range:${rangeKey}`),
  });

  const profile = profileQ.data;
  const meals = (mealsQ.data ?? []) as MealRow[];
  const water = (waterQ.data ?? []) as WaterRow[];
  const rangeMeals = (rangeQ.data ?? []) as MealRow[];

  // Signed URLs for meal photos (batched)
  const signFn = useServerFn(signMealPhotos);
  const photoPaths = useMemo(() => {
    const set = new Set<string>();
    for (const m of rangeMeals) if (m.image_path) set.add(m.image_path);
    for (const m of meals) if (m.image_path) set.add(m.image_path);
    return Array.from(set);
  }, [rangeMeals, meals]);
  const photosQ = useQuery({
    queryKey: ["meal-photos", photoPaths.join("|")],
    queryFn: () => signFn({ data: { paths: photoPaths } }),
    enabled: photoPaths.length > 0,
    staleTime: 50 * 60 * 1000,
  });
  const photoUrls = (photosQ.data ?? {}) as Record<string, string>;


  // Persist for offline
  useEffect(() => {
    if (profile) writeCache("profile", profile);
  }, [profile]);
  useEffect(() => {
    if (mealsQ.data) writeCache("meals", mealsQ.data);
  }, [mealsQ.data]);
  useEffect(() => {
    if (waterQ.data) writeCache("water", waterQ.data);
  }, [waterQ.data]);
  useEffect(() => {
    if (rangeQ.data) writeCache(`meals-range:${rangeKey}`, rangeQ.data);
  }, [rangeQ.data, rangeKey]);

  // Background sync state — queue length + last sync timestamp.
  const [syncTick, setSyncTick] = useState(0);
  const [syncing, setSyncing] = useState(false);
  useEffect(() => {
    const refresh = () => setSyncTick((x) => x + 1);
    const unsub = subscribeQueue(refresh);
    const onOnline = async () => {
      setSyncing(true);
      try {
        const r = await flushQueue(saveFn as never);
        if (r.synced > 0) {
          queryClient.invalidateQueries({ queryKey: ["meals"] });
          queryClient.invalidateQueries({ queryKey: ["meals-range"] });
        }
      } finally {
        setSyncing(false);
      }
    };
    window.addEventListener("online", onOnline);
    if (typeof navigator !== "undefined" && navigator.onLine) void onOnline();
    return () => {
      unsub();
      window.removeEventListener("online", onOnline);
    };
  }, [queryClient, saveFn]);
  const pendingCount = useMemo(() => queueLength(), [syncTick]);
  const syncStatus = useMemo(() => getSyncStatus(), [syncTick]);

  // Edit dialog state
  const [editingMeal, setEditingMeal] = useState<MealRow | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const invalidateMeals = () => {
    queryClient.invalidateQueries({ queryKey: ["meals"] });
    queryClient.invalidateQueries({ queryKey: ["meals-range"] });
  };

  const updateMutation = useMutation({
    mutationFn: (data: EditableMeal) => updateFn({ data }),
    onSuccess: () => {
      invalidateMeals();
      setEditOpen(false);
      toast.success("Meal updated successfully");
    },
    onError: (e) => {
      toast.error(e instanceof Error ? e.message : "Could not update meal");
    },
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => {
      invalidateMeals();
      setEditOpen(false);
      toast.success("Meal removed from log");
    },
    onError: (e) => {
      toast.error(e instanceof Error ? e.message : "Could not delete meal");
    },
  });

  const manualSync = async () => {
    setSyncing(true);
    try {
      const r = await flushQueue(saveFn as never);
      if (r.synced > 0) invalidateMeals();
    } finally {
      setSyncing(false);
    }
  };

  // Redirect to onboarding if profile is incomplete (when online & loaded)
  useEffect(() => {
    if (profileQ.isFetched && profile && !profile.onboarded_at) {
      navigate({ to: "/onboarding" });
    }
  }, [profile, profileQ.isFetched, navigate]);


  if (!profile && profileQ.isLoading) {
    return (
      <AppShell>
        <div className="space-y-6">
          <SkeletonCard />
          <SkeletonList rows={3} />
        </div>
      </AppShell>
    );
  }
  if (!profile) {
    return (
      <AppShell>
        <EmptyState
          title="Profile not available offline"
          description="Please connect to the internet to load your nutrition profile for the first time."
          action={{ label: "Retry", onClick: () => profileQ.refetch() }}
        />
      </AppShell>
    );
  }

  // Today's totals from the 7-day meals list (independent of filters)
  const todaysMeals = meals.filter((m) => new Date(m.eaten_at) >= today);
  const sum = (k: keyof MealRow) =>
    todaysMeals.reduce((a, b) => a + (Number(b[k as keyof MealRow]) || 0), 0);
  const consumed = sum("total_kcal");
  const protein = sum("total_protein_g");
  const carbs = sum("total_carbs_g");
  const fat = sum("total_fat_g");
  const fiber = sum("total_fiber_g");

  const target = profile.target_kcal ?? 2000;
  const pct = Math.min(100, Math.round((consumed / target) * 100));
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  const MACROS = [
    { name: "Protein", value: protein, target: profile.target_protein_g ?? 0, color: "var(--brand)" },
    { name: "Carbs", value: carbs, target: profile.target_carbs_g ?? 0, color: "#60A5FA" },
    { name: "Fats", value: fat, target: profile.target_fat_g ?? 0, color: "#F59E0B" },
    { name: "Fiber", value: fiber, target: profile.target_fiber_g ?? 0, color: "#A78BFA" },
  ];

  // Filtered meals for timeline
  const filtered = rangeMeals.filter((m) => {
    if (mealKind !== "all" && classifyMealTime(new Date(m.eaten_at)) !== mealKind) return false;
    if ((m.health_score ?? 0) < minHealth) return false;
    if (search && !(m.summary ?? "").toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });
  const groups = groupByDay(filtered);

  const insights = computeInsights(meals, profile);
  const streak = loggingStreak(meals);
  const badgeData = computeBadges(meals, water, profile);
  const waterTarget = profile.target_water_ml ?? 2500;

  const avgHealth =
    meals.length > 0
      ? Math.round(meals.reduce((a, b) => a + (b.health_score ?? 0), 0) / meals.length)
      : 0;

  const exportSet = filtered.length ? filtered : rangeMeals;
  const exportRange = {
    from: new Date(fromDate + "T00:00:00"),
    to: new Date(toDate + "T23:59:59"),
  };
  const onExportPdf = async () => {
    try {
      const { exportMealReport } = await import("@/lib/pdf-export");
      exportMealReport({ meals: exportSet, profile, ...exportRange });
      toast.success("PDF report generated");
    } catch {
      toast.error("Could not export PDF report");
    }
  };
  const onExportCsvMeals = async () => {
    try {
      const { exportMealsCsv } = await import("@/lib/csv-export");
      exportMealsCsv({ meals: exportSet, ...exportRange });
      toast.success("CSV meals exported");
    } catch {
      toast.error("Could not export CSV");
    }
  };
  const onExportCsvTotals = async () => {
    try {
      const { exportTotalsCsv } = await import("@/lib/csv-export");
      exportTotalsCsv({ meals: exportSet, ...exportRange });
      toast.success("CSV totals exported");
    } catch {
      toast.error("Could not export CSV");
    }
  };


  return (
    <AppShell>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            nutrition dashboard · {today.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
            Good {greet()}, {profile.display_name ?? "friend"}.
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {todaysMeals.length === 0
              ? "No meals logged yet today. Snap your first."
              : `${todaysMeals.length} meal${todaysMeals.length === 1 ? "" : "s"} logged · ${consumed} / ${target} kcal.`}
          </p>
        </div>
        <Link
          to="/analyze"
          className="rounded-full bg-brand px-5 py-2.5 text-sm font-medium text-base ring-1 ring-brand transition hover:brightness-110"
        >
          + Log meal
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card label="energy · kcal" className="lg:row-span-2">
          <div className="flex flex-col items-center">
            <div className="relative">
              <svg width="180" height="180" className="-rotate-90">
                <circle cx="90" cy="90" r={radius} stroke="rgba(255,255,255,0.06)" strokeWidth="10" fill="none" />
                <circle
                  cx="90"
                  cy="90"
                  r={radius}
                  stroke="url(#g)"
                  strokeWidth="10"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                  strokeLinecap="round"
                  className="transition-all duration-700"
                />
                <defs>
                  <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="var(--brand)" />
                    <stop offset="100%" stopColor="var(--brand-glow)" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">consumed</span>
                <span className="mt-1 text-4xl font-semibold tabular-nums">{consumed}</span>
                <span className="text-xs text-muted-foreground">/ {target} kcal</span>
              </div>
            </div>
            <div className="mt-6 grid w-full grid-cols-3 gap-3 text-center">
              <Mini label="TDEE" value={profile.tdee_kcal ?? 0} />
              <Mini label="target" value={target} accent />
              <Mini label="remain" value={Math.max(0, target - consumed)} />
            </div>
          </div>
        </Card>

        <Card label="macros · today" className="lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            {MACROS.map((m) => {
              const p = m.target > 0 ? Math.min(100, Math.round((m.value / m.target) * 100)) : 0;
              return (
                <div key={m.name}>
                  <div className="mb-1.5 flex items-baseline justify-between">
                    <span className="text-sm font-medium">{m.name}</span>
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                      {m.value}
                      <span className="opacity-50">/{m.target}g</span>
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
                    <div className="h-full rounded-full transition-all" style={{ width: `${p}%`, background: m.color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card label="streak · health · 7d">
          <div className="flex items-baseline gap-2">
            <span className="text-5xl font-semibold tabular-nums text-brand">{streak}</span>
            <span className="text-sm text-muted-foreground">day streak</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums">{avgHealth || "—"}</span>
            <span className="text-xs text-muted-foreground">/ 100 avg health score</span>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            {meals.length} meal{meals.length === 1 ? "" : "s"} · last 7 days
          </p>
        </Card>

        <Card label="profile · biometrics">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <Kv k="Age" v={`${profile.age ?? "—"} yrs`} />
            <Kv k="Sex" v={profile.sex ?? "—"} />
            <Kv k="Height" v={`${profile.height_cm ?? "—"} cm`} />
            <Kv k="Weight" v={`${profile.weight_kg ?? "—"} kg`} />
            <Kv k="Goal" v={profile.goal ?? "—"} />
            <Kv k="Activity" v={(profile.activity_level ?? "—").toString().replace("_", " ")} />
          </div>
          <Link to="/settings" className="mt-4 inline-block text-xs text-brand hover:underline">
            Edit in settings →
          </Link>
        </Card>
      </div>

      {/* Hydration + Badges */}
      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_2fr]">
        <WaterCard targetMl={waterTarget} />
        <BadgesStrip
          badges={badgeData.badges}
          macroAdherence={badgeData.macroAdherence}
          mealStreak={badgeData.mealStreak}
          waterStreak={badgeData.waterStreak}
        />
      </div>

      {/* AI quota + smart macro adjustment */}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <QuotaCard />
        <MacroAdjustCard />
      </div>


      {/* Insights */}
      <div className="mt-6">
        <Card label="personalized insights">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {insights.map((i) => (
              <div
                key={i.id}
                className={`rounded-lg border p-3 ${
                  i.tone === "good"
                    ? "border-brand/30 bg-brand/10"
                    : i.tone === "warn"
                      ? "border-amber-500/30 bg-amber-500/10"
                      : "border-white/10 bg-white/[0.02]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`size-1.5 rounded-full ${
                      i.tone === "good" ? "bg-brand" : i.tone === "warn" ? "bg-amber-400" : "bg-white/40"
                    }`}
                  />
                  <div
                    className={`text-sm font-medium ${
                      i.tone === "good" ? "text-brand" : i.tone === "warn" ? "text-amber-300" : ""
                    }`}
                  >
                    {i.title}
                  </div>
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">{i.detail}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Sync status */}
      <div className="mt-6">
        <Card label="background sync">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`size-2 rounded-full ${
                pendingCount > 0
                  ? "animate-pulse bg-amber-400"
                  : syncStatus.last_error
                    ? "bg-red-400"
                    : "bg-brand"
              }`}
            />
            <div className="text-sm">
              {pendingCount > 0 ? (
                <>
                  <span className="font-medium">{pendingCount}</span>{" "}
                  <span className="text-muted-foreground">
                    offline analysis{pendingCount === 1 ? "" : "es"} pending sync
                  </span>
                </>
              ) : syncStatus.last_error ? (
                <span className="text-red-300">Sync error: {syncStatus.last_error}</span>
              ) : (
                <span className="text-muted-foreground">
                  All meals synced
                  {syncStatus.last_sync_at
                    ? ` · last ${new Date(syncStatus.last_sync_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}`
                    : ""}
                </span>
              )}
            </div>
            <button
              onClick={manualSync}
              disabled={syncing || pendingCount === 0}
              className="ml-auto rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground transition hover:bg-white/10 disabled:opacity-40"
            >
              {syncing ? "Syncing…" : "Sync now"}
            </button>
          </div>
        </Card>
      </div>

      {/* Charts */}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card label="calorie trend · 7d">
          <Suspense fallback={<SkeletonCard />}>
            <CalorieTrendChart meals={meals} profile={profile} />
          </Suspense>
        </Card>
        <Card label="health score trend · 7d">
          <Suspense fallback={<SkeletonCard />}>
            <HealthScoreTrendChart meals={meals} />
          </Suspense>
        </Card>
        <Card label="macro balance · 7d" className="lg:col-span-2">
          <Suspense fallback={<SkeletonCard />}>
            <MacroBalanceChart meals={meals} profile={profile} />
          </Suspense>
        </Card>
      </div>

      {/* History with filters */}
      <div className="mt-6">
        <Card
          label="meal history"
          action={
            <div className="flex flex-wrap items-center gap-1.5">
              <ExportBtn onClick={onExportCsvTotals} disabled={exportSet.length === 0}>
                CSV · totals
              </ExportBtn>
              <ExportBtn onClick={onExportCsvMeals} disabled={exportSet.length === 0}>
                CSV · meals
              </ExportBtn>
              <ExportBtn onClick={onExportPdf} disabled={exportSet.length === 0}>
                PDF
              </ExportBtn>
            </div>
          }
        >

          {/* Filter bar */}
          <div className="mb-4 grid gap-3 md:grid-cols-[1fr_1fr_1fr_1fr_2fr]">
            <Filter label="From">
              <input
                type="date"
                value={fromDate}
                max={toDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full rounded-md border border-white/10 bg-white/[0.03] px-2 py-1.5 text-xs focus:border-brand/40 focus:outline-none"
              />
            </Filter>
            <Filter label="To">
              <input
                type="date"
                value={toDate}
                min={fromDate}
                max={localDay(today)}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full rounded-md border border-white/10 bg-white/[0.03] px-2 py-1.5 text-xs focus:border-brand/40 focus:outline-none"
              />
            </Filter>
            <Filter label="Meal type">
              <select
                value={mealKind}
                onChange={(e) => setMealKind(e.target.value as MealKind)}
                className="w-full rounded-md border border-white/10 bg-white/[0.03] px-2 py-1.5 text-xs capitalize focus:border-brand/40 focus:outline-none"
              >
                <option value="all">All</option>
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snack">Snack / late</option>
              </select>
            </Filter>
            <Filter label={`Min health · ${minHealth}`}>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={minHealth}
                onChange={(e) => setMinHealth(Number(e.target.value))}
                className="w-full accent-[var(--brand)]"
              />
            </Filter>
            <Filter label="Search">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="e.g. salad, pasta…"
                className="w-full rounded-md border border-white/10 bg-white/[0.03] px-2 py-1.5 text-xs focus:border-brand/40 focus:outline-none"
              />
            </Filter>
          </div>

          {filtered.length === 0 ? (
            rangeQ.isLoading ? (
              <SkeletonList rows={3} className="py-4" />
            ) : (
              <EmptyState
                title={rangeMeals.length === 0 ? "No meals logged in this period" : "No meals match these filters"}
                description="Snap a picture or add your ingredients to track your daily calories, protein, and nutrients."
                action={{ label: "Analyze a meal", to: "/analyze" }}
                className="my-4"
              />
            )
          ) : (
            <div className="space-y-6">
              {groups.map(([day, items]) => (
                <div key={day}>
                  <div className="mb-3 flex items-center gap-3">
                    <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                      {day}
                    </span>
                    <div className="h-px flex-1 bg-white/5" />
                    <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                      {items.reduce((a, b) => a + b.total_kcal, 0)} kcal
                    </span>
                  </div>
                  <div className="relative ml-2 space-y-3 border-l border-white/10 pl-5">
                    {items.map((m) => (
                      <div key={m.id} className="relative">
                        <span className="absolute -left-[27px] top-2 size-2.5 rounded-full bg-brand ring-4 ring-base" />
                        <div className="flex items-start gap-3 rounded-lg border border-white/5 bg-white/[0.02] p-3">
                          {m.image_path && photoUrls[m.image_path] ? (
                            <img
                              src={photoUrls[m.image_path]}
                              alt="meal"
                              loading="lazy"
                              className="size-14 shrink-0 rounded-md object-cover ring-1 ring-white/10"
                            />
                          ) : m.image_path ? (
                            <div className="size-14 shrink-0 animate-pulse rounded-md bg-white/5" />
                          ) : null}
                          <div className="flex-1">

                            <div className="flex items-baseline gap-2">
                              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                                {new Date(m.eaten_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                              </span>
                              <span className="text-sm font-medium">{m.summary || "Meal"}</span>
                              <span className="rounded-full bg-white/5 px-1.5 py-0.5 font-mono text-[9px] uppercase text-muted-foreground">
                                {classifyMealTime(new Date(m.eaten_at))}
                              </span>
                            </div>
                            <div className="mt-1 flex flex-wrap gap-x-3 font-mono text-[11px] text-muted-foreground">
                              <span>P {m.total_protein_g}g</span>
                              <span>C {m.total_carbs_g}g</span>
                              <span>F {m.total_fat_g}g</span>
                              <span>Fib {m.total_fiber_g}g</span>
                            </div>
                            {Array.isArray(m.warnings) && (m.warnings as string[]).length > 0 && (
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {(m.warnings as string[]).map((w) => (
                                  <span
                                    key={w}
                                    className="rounded-full bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] uppercase text-amber-300 ring-1 ring-amber-500/30"
                                  >
                                    {w}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <div className="text-right">
                              <div className="text-base font-semibold tabular-nums">{m.total_kcal}</div>
                              <div className="font-mono text-[10px] text-brand">
                                {m.health_score ?? "—"}/100
                              </div>
                            </div>
                            <button
                              onClick={() => {
                                setEditingMeal(m);
                                setEditOpen(true);
                              }}
                              className="rounded-full border border-white/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-muted-foreground transition hover:bg-white/5 hover:text-foreground"
                            >
                              Edit
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}

                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <EditMealDialog
        meal={editingMeal}
        open={editOpen}
        onOpenChange={setEditOpen}
        onSave={async (data) => {
          await updateMutation.mutateAsync(data);
        }}
        onDelete={async (id) => {
          await deleteMutation.mutateAsync(id);
        }}

        saving={updateMutation.isPending}
        deleting={deleteMutation.isPending}
      />
    </AppShell>
  );
}

function ExportBtn({
  onClick,
  disabled,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="rounded-full border border-brand/30 bg-brand/10 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-brand transition hover:bg-brand/20 disabled:opacity-40"
    >
      {children}
    </button>
  );
}


function greet() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 18) return "afternoon";
  return "evening";
}

function groupByDay<T extends { eaten_at: string }>(rows: T[]): [string, T[]][] {
  const out = new Map<string, T[]>();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const y = new Date(today);
  y.setDate(y.getDate() - 1);
  for (const r of rows) {
    const d = new Date(r.eaten_at);
    let label: string;
    if (d >= today) label = "Today";
    else if (d >= y) label = "Yesterday";
    else label = d.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
    if (!out.has(label)) out.set(label, []);
    out.get(label)!.push(r);
  }
  return Array.from(out.entries());
}

function Mini({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div>
      <div className="font-mono text-[10px] uppercase text-muted-foreground">{label}</div>
      <div className={`mt-1 text-sm font-semibold tabular-nums ${accent ? "text-brand" : ""}`}>{value}</div>
    </div>
  );
}

function Kv({ k, v }: { k: string; v: string | number }) {
  return (
    <div className="rounded-md border border-white/5 bg-white/[0.02] px-3 py-2">
      <div className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">{k}</div>
      <div className="mt-0.5 text-sm capitalize">{v}</div>
    </div>
  );
}

function Filter({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="mb-1 font-mono text-[9px] uppercase tracking-widest text-muted-foreground">{label}</div>
      {children}
    </label>
  );
}
