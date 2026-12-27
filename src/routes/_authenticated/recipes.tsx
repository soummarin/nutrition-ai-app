import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell, Card } from "@/components/AppShell";
import { SkeletonList } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/EmptyState";
import {
  generateRecipes,
  saveRecipe,
  listRecipes,
  planRecipe,
  deleteRecipe,
} from "@/lib/recipes.functions";

export const Route = createFileRoute("/_authenticated/recipes")({
  head: () => ({
    meta: [
      { title: "Recipes — NutriMind AI" },
      { name: "description", content: "AI-generated recipes from your pantry and recent meal history." },
    ],
  }),
  component: RecipesPage,
});

type Idea = {
  title: string;
  summary: string;
  ingredients: string[];
  instructions: string[];
  est_kcal: number;
  est_protein_g: number;
  est_carbs_g: number;
  est_fat_g: number;
};

type SavedRecipe = Idea & {
  id: string;
  planned_day: string | null;
  planned_slot: string | null;
};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SLOTS = ["Breakfast", "Lunch", "Dinner", "Snack"];

function RecipesPage() {
  const qc = useQueryClient();
  const genFn = useServerFn(generateRecipes);
  const saveFn = useServerFn(saveRecipe);
  const listFn = useServerFn(listRecipes);
  const planFn = useServerFn(planRecipe);
  const delFn = useServerFn(deleteRecipe);

  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const savedQ = useQuery({
    queryKey: ["recipes"],
    queryFn: () => listFn() as Promise<SavedRecipe[]>,
  });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["recipes"] });

  const genMut = useMutation({
    mutationFn: async () => (await genFn()) as { recipes: Idea[] },
    onSuccess: (r) => {
      setIdeas(r.recipes ?? []);
      setErr(null);
    },
    onError: (e: unknown) => setErr(e instanceof Error ? e.message : "Generation failed"),
  });
  const saveMut = useMutation({
    mutationFn: (idea: Idea) => saveFn({ data: idea }),
    onSuccess: () => {
      invalidate();
      toast.success("Recipe saved");
    },
    onError: () => toast.error("Could not save recipe"),
  });
  const planMut = useMutation({
    mutationFn: (v: { id: string; planned_day: string | null; planned_slot: string | null }) =>
      planFn({ data: v }),
    onSuccess: () => {
      invalidate();
      toast.success("Weekly meal plan updated");
    },
    onError: () => toast.error("Could not update plan"),
  });
  const delMut = useMutation({
    mutationFn: (id: string) => delFn({ data: { id } }),
    onSuccess: () => {
      invalidate();
      toast.success("Recipe removed");
    },
    onError: () => toast.error("Could not delete recipe"),
  });

  const saved = savedQ.data ?? [];

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            recipes · AI · pantry-aware
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Recipe ideas</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Generated from your{" "}
            <Link to="/ingredients" className="text-brand hover:underline">saved ingredients</Link>{" "}
            and recent meals.
          </p>
        </div>
        <button
          onClick={() => genMut.mutate()}
          disabled={genMut.isPending}
          className="rounded-full bg-brand px-5 py-2.5 text-sm font-medium text-base ring-1 ring-brand transition hover:brightness-110 disabled:opacity-50"
        >
          {genMut.isPending ? "Generating…" : "Generate 3 ideas"}
        </button>
      </div>

      {err && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">{err}</div>
      )}

      {ideas.length > 0 && (
        <div className="mb-8">
          <div className="mb-3 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            fresh ideas · approve to save
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {ideas.map((idea, i) => (
              <RecipeCard
                key={i}
                recipe={idea}
                onSave={() => saveMut.mutate(idea)}
                saving={saveMut.isPending}
              />
            ))}
          </div>
        </div>
      )}

      <div className="mb-3 flex items-baseline justify-between">
        <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          saved · {saved.length}
        </div>
      </div>

      {savedQ.isLoading ? (
        <SkeletonList rows={3} />
      ) : saved.length === 0 ? (
        <EmptyState
          title="No saved recipes yet"
          description="Generate recipe suggestions tailored to your calorie goals, or save ideas from your pantry."
          action={{ label: "Generate ideas", onClick: () => genMut.mutate() }}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {saved.map((r) => (
            <SavedRecipeCard
              key={r.id}
              recipe={r}
              onDelete={() => delMut.mutate(r.id)}
              onPlan={(day, slot) =>
                planMut.mutate({ id: r.id, planned_day: day, planned_slot: slot })
              }
            />
          ))}
        </div>
      )}
    </AppShell>
  );
}

function RecipeCard({
  recipe,
  onSave,
  saving,
}: {
  recipe: Idea;
  onSave: () => void;
  saving: boolean;
}) {
  return (
    <Card label="idea">
      <h3 className="text-base font-semibold leading-tight">{recipe.title}</h3>
      <p className="mt-1 text-xs text-muted-foreground">{recipe.summary}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Macro label="kcal" v={recipe.est_kcal} c="var(--brand)" />
        <Macro label="P" v={recipe.est_protein_g} c="var(--brand)" />
        <Macro label="C" v={recipe.est_carbs_g} c="#60A5FA" />
        <Macro label="F" v={recipe.est_fat_g} c="#F59E0B" />
      </div>
      <details className="mt-3 text-xs">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Ingredients & steps</summary>
        <ul className="mt-2 list-disc pl-4 text-muted-foreground">
          {recipe.ingredients.map((i, n) => (<li key={n}>{i}</li>))}
        </ul>
        <ol className="mt-2 list-decimal pl-4 text-muted-foreground">
          {recipe.instructions.map((s, n) => (<li key={n}>{s}</li>))}
        </ol>
      </details>
      <button
        onClick={onSave}
        disabled={saving}
        className="mt-3 w-full rounded-full bg-brand/10 px-4 py-2 text-sm font-medium text-brand ring-1 ring-brand/30 transition hover:bg-brand/20 disabled:opacity-50"
      >
        Save recipe
      </button>
    </Card>
  );
}

function SavedRecipeCard({
  recipe,
  onDelete,
  onPlan,
}: {
  recipe: SavedRecipe;
  onDelete: () => void;
  onPlan: (day: string | null, slot: string | null) => void;
}) {
  const [day, setDay] = useState(recipe.planned_day ?? "");
  const [slot, setSlot] = useState(recipe.planned_slot ?? "");

  return (
    <Card label={recipe.planned_day ? `planned · ${recipe.planned_day} ${recipe.planned_slot ?? ""}` : "saved"}>
      <h3 className="text-base font-semibold leading-tight">{recipe.title}</h3>
      <p className="mt-1 text-xs text-muted-foreground">{recipe.summary}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Macro label="kcal" v={recipe.est_kcal} c="var(--brand)" />
        <Macro label="P" v={recipe.est_protein_g} c="var(--brand)" />
        <Macro label="C" v={recipe.est_carbs_g} c="#60A5FA" />
        <Macro label="F" v={recipe.est_fat_g} c="#F59E0B" />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <select
          value={day}
          onChange={(e) => setDay(e.target.value)}
          className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-xs"
        >
          <option value="">— day —</option>
          {DAYS.map((d) => (<option key={d} value={d}>{d}</option>))}
        </select>
        <select
          value={slot}
          onChange={(e) => setSlot(e.target.value)}
          className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-xs"
        >
          <option value="">— slot —</option>
          {SLOTS.map((s) => (<option key={s} value={s}>{s}</option>))}
        </select>
      </div>
      <div className="mt-2 flex gap-2">
        <button
          onClick={() => onPlan(day || null, slot || null)}
          className="flex-1 rounded-full bg-brand/10 px-3 py-1.5 text-xs text-brand ring-1 ring-brand/30 hover:bg-brand/20"
        >
          {recipe.planned_day ? "Update plan" : "Add to plan"}
        </button>
        <button
          onClick={onDelete}
          className="rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/20"
        >
          Delete
        </button>
      </div>
    </Card>
  );
}

function Macro({ label, v, c }: { label: string; v: number; c: string }) {
  return (
    <span
      className="rounded-full border border-white/10 bg-white/[0.02] px-2 py-0.5 font-mono text-[10px] tabular-nums"
      style={{ color: c }}
    >
      {label} {v}
    </span>
  );
}
