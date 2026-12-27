import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell, Card } from "@/components/AppShell";
import { SkeletonList } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/EmptyState";
import {
  listIngredients,
  addIngredient,
  updateIngredient,
  deleteIngredient,
} from "@/lib/ingredients.functions";

export const Route = createFileRoute("/_authenticated/ingredients")({
  head: () => ({
    meta: [
      { title: "Pantry — NutriMind AI" },
      { name: "description", content: "Manage your saved ingredients used by the AI recipe generator." },
    ],
  }),
  component: IngredientsPage,
});

type Row = {
  id: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  category: string | null;
  notes: string | null;
};

const CATEGORIES = ["produce", "protein", "grain", "dairy", "pantry", "spice", "other"];

function IngredientsPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listIngredients);
  const addFn = useServerFn(addIngredient);
  const updateFn = useServerFn(updateIngredient);
  const deleteFn = useServerFn(deleteIngredient);

  const { data, isLoading } = useQuery({
    queryKey: ["ingredients"],
    queryFn: () => listFn() as Promise<Row[]>,
  });

  const [draft, setDraft] = useState({ name: "", quantity: "", unit: "", category: "produce" });
  const [editing, setEditing] = useState<Row | null>(null);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["ingredients"] });

  const addMut = useMutation({
    mutationFn: () =>
      addFn({
        data: {
          name: draft.name.trim(),
          quantity: draft.quantity ? Number(draft.quantity) : null,
          unit: draft.unit.trim() || null,
          category: draft.category,
        },
      }),
    onSuccess: () => {
      setDraft({ name: "", quantity: "", unit: "", category: "produce" });
      invalidate();
      toast.success("Ingredient added to pantry");
    },
    onError: () => toast.error("Could not add ingredient"),
  });
  const updateMut = useMutation({
    mutationFn: (row: Row) =>
      updateFn({
        data: {
          id: row.id,
          name: row.name,
          quantity: row.quantity,
          unit: row.unit,
          category: row.category,
          notes: row.notes,
        },
      }),
    onSuccess: () => {
      setEditing(null);
      invalidate();
      toast.success("Ingredient updated");
    },
    onError: () => toast.error("Could not update ingredient"),
  });
  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => {
      invalidate();
      toast.success("Ingredient removed");
    },
    onError: () => toast.error("Could not remove ingredient"),
  });

  const items = data ?? [];
  const grouped = items.reduce<Record<string, Row[]>>((acc, it) => {
    const k = it.category ?? "other";
    (acc[k] ??= []).push(it);
    return acc;
  }, {});

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            pantry · {items.length} ingredient{items.length === 1 ? "" : "s"}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Saved ingredients</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Used by the AI recipe generator to suggest meals you can actually cook.
          </p>
        </div>
      </div>

      <Card label="add new" className="mb-6">
        <div className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr_1fr_auto]">
          <input
            placeholder="e.g. chicken breast"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm focus:border-brand/40 focus:outline-none"
          />
          <input
            placeholder="qty"
            type="number"
            value={draft.quantity}
            onChange={(e) => setDraft({ ...draft, quantity: e.target.value })}
            className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm focus:border-brand/40 focus:outline-none"
          />
          <input
            placeholder="unit (g, ml, …)"
            value={draft.unit}
            onChange={(e) => setDraft({ ...draft, unit: e.target.value })}
            className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm focus:border-brand/40 focus:outline-none"
          />
          <select
            value={draft.category}
            onChange={(e) => setDraft({ ...draft, category: e.target.value })}
            className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm capitalize"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button
            disabled={!draft.name.trim() || addMut.isPending}
            onClick={() => addMut.mutate()}
            className="rounded-full bg-brand px-4 py-2 text-sm font-medium text-base ring-1 ring-brand transition hover:brightness-110 disabled:opacity-50"
          >
            {addMut.isPending ? "Adding…" : "+ Add"}
          </button>
        </div>
      </Card>

      {isLoading ? (
        <SkeletonList rows={3} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Your pantry is empty"
          description="Add your staple foods and ingredients above to help the AI suggest recipes you can cook right now."
        />
      ) : (
        <div className="space-y-4">
          {CATEGORIES.filter((c) => grouped[c]?.length).map((cat) => (
            <Card key={cat} label={cat}>
              <div className="divide-y divide-white/5">
                {grouped[cat].map((it) => {
                  const isEd = editing?.id === it.id;
                  return (
                    <div key={it.id} className="flex flex-wrap items-center gap-3 py-2.5">
                      {isEd ? (
                        <>
                          <input
                            value={editing!.name}
                            onChange={(e) => setEditing({ ...editing!, name: e.target.value })}
                            className="flex-1 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-sm"
                          />
                          <input
                            type="number"
                            value={editing!.quantity ?? ""}
                            onChange={(e) =>
                              setEditing({
                                ...editing!,
                                quantity: e.target.value ? Number(e.target.value) : null,
                              })
                            }
                            className="w-20 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-sm"
                          />
                          <input
                            value={editing!.unit ?? ""}
                            onChange={(e) => setEditing({ ...editing!, unit: e.target.value })}
                            className="w-20 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-sm"
                          />
                          <button
                            onClick={() => updateMut.mutate(editing!)}
                            className="rounded-full bg-brand px-3 py-1 text-xs text-base"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditing(null)}
                            className="rounded-full border border-white/10 px-3 py-1 text-xs text-muted-foreground"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <div className="flex-1">
                            <div className="text-sm font-medium">{it.name}</div>
                            <div className="font-mono text-[11px] text-muted-foreground">
                              {it.quantity ? `${it.quantity}${it.unit ?? ""}` : "no quantity"}
                            </div>
                          </div>
                          <button
                            onClick={() => setEditing(it)}
                            className="rounded-full border border-white/10 px-3 py-1 text-xs text-muted-foreground hover:bg-white/5"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteMut.mutate(it.id)}
                            className="rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs text-red-300 hover:bg-red-500/20"
                          >
                            Remove
                          </button>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}
