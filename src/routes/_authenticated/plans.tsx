import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Fragment } from "react";
import { toast } from "sonner";
import { AppShell, Card } from "@/components/AppShell";
import { EmptyState } from "@/components/EmptyState";
import { listRecipes, planRecipe } from "@/lib/recipes.functions";

export const Route = createFileRoute("/_authenticated/plans")({
  head: () => ({
    meta: [
      { title: "Meal Plans — NutriMind AI" },
      { name: "description", content: "Your weekly meal plan. Pin saved recipes to days and meal slots." },
    ],
  }),
  component: PlansPage,
});

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SLOTS = ["Breakfast", "Lunch", "Dinner", "Snack"] as const;

type Recipe = {
  id: string;
  title: string;
  est_kcal: number;
  est_protein_g: number;
  planned_day: string | null;
  planned_slot: string | null;
};

function PlansPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listRecipes);
  const planFn = useServerFn(planRecipe);
  const { data } = useQuery({
    queryKey: ["recipes"],
    queryFn: () => listFn() as Promise<Recipe[]>,
  });
  const recipes = data ?? [];
  const planned = recipes.filter((r) => r.planned_day && r.planned_slot);

  const unplanMut = useMutation({
    mutationFn: (id: string) =>
      planFn({ data: { id, planned_day: null, planned_slot: null } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["recipes"] });
      toast.success("Meal unpinned from weekly plan");
    },
    onError: () => toast.error("Could not unpin recipe"),
  });

  const cellFor = (day: string, slot: string) =>
    planned.find((r) => r.planned_day === day && r.planned_slot === slot);

  const dailyKcal: Record<string, number> = {};
  for (const r of planned) {
    dailyKcal[r.planned_day!] = (dailyKcal[r.planned_day!] ?? 0) + r.est_kcal;
  }
  const avgKcal =
    Object.values(dailyKcal).length > 0
      ? Math.round(Object.values(dailyKcal).reduce((a, b) => a + b, 0) / Object.values(dailyKcal).length)
      : 0;
  const avgProtein =
    planned.length > 0
      ? Math.round(planned.reduce((a, b) => a + b.est_protein_g, 0) / Math.max(1, Object.keys(dailyKcal).length))
      : 0;

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            meal plan · {planned.length} pinned · {recipes.length} saved
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Weekly nutrition plan</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pin saved recipes from <Link to="/recipes" className="text-brand hover:underline">Recipes</Link> to fill the grid.
          </p>
        </div>
        <Link
          to="/recipes"
          className="rounded-full bg-brand px-5 py-2 text-sm font-medium text-base ring-1 ring-brand transition hover:brightness-110"
        >
          + Generate recipes
        </Link>
      </div>

      <div className="overflow-x-auto">
        {recipes.length === 0 ? (
          <EmptyState
            title="No recipes saved yet"
            description="Generate meal ideas tailored to your calorie and macro targets, then pin them to your weekly schedule."
            action={{ label: "Generate your first recipe", to: "/recipes" }}
          />
        ) : (
        <div className="grid min-w-[820px] grid-cols-[100px_repeat(7,minmax(0,1fr))] gap-2">
          <div />
          {DAYS.map((d) => (
            <div key={d} className="text-center font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              {d}
              {dailyKcal[d] ? (
                <div className="font-mono text-[9px] text-brand">{dailyKcal[d]} kcal</div>
              ) : null}
            </div>
          ))}

          {SLOTS.map((slot) => (
            <Fragment key={slot}>
              <div className="flex items-center justify-end pr-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                {slot}
              </div>
              {DAYS.map((d) => {
                const r = cellFor(d, slot);
                return (
                  <div
                    key={d + slot}
                    className={`group rounded-lg border p-3 transition ${
                      r
                        ? "border-brand/30 bg-brand/[0.06]"
                        : "border-dashed border-white/10 bg-white/[0.02]"
                    }`}
                  >
                    {r ? (
                      <>
                        <div className="text-xs font-medium leading-snug">{r.title}</div>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="font-mono text-[10px] text-muted-foreground">{r.est_kcal} kcal</span>
                          <button
                            onClick={() => unplanMut.mutate(r.id)}
                            className="font-mono text-[9px] text-muted-foreground opacity-0 transition hover:text-red-300 group-hover:opacity-100"
                          >
                            unpin
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="text-center text-[10px] text-muted-foreground/60">empty</div>
                    )}
                  </div>
                );
              })}
            </Fragment>
          ))}
        </div>
        )}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Card label="Avg kcal/day"><div className="text-2xl font-semibold tabular-nums">{avgKcal || "—"}</div></Card>
        <Card label="Avg protein/day"><div className="text-2xl font-semibold tabular-nums">{avgProtein || "—"}g</div></Card>
        <Card label="Slots filled"><div className="text-2xl font-semibold tabular-nums">{planned.length} / 28</div></Card>
      </div>
    </AppShell>
  );
}
