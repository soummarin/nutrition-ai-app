import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { MealRow } from "@/lib/insights";

export type EditableMeal = {
  id: string;
  summary: string;
  health_score: number;
  total_kcal: number;
  total_protein_g: number;
  total_carbs_g: number;
  total_fat_g: number;
  total_fiber_g: number;
};

type Props = {
  meal: MealRow | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSave: (data: EditableMeal) => Promise<void> | void;
  onDelete: (id: string) => Promise<void> | void;
  saving?: boolean;
  deleting?: boolean;
};

export function EditMealDialog({
  meal,
  open,
  onOpenChange,
  onSave,
  onDelete,
  saving,
  deleting,
}: Props) {
  const [form, setForm] = useState<EditableMeal | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (meal) {
      setForm({
        id: meal.id,
        summary: meal.summary ?? "",
        health_score: meal.health_score ?? 0,
        total_kcal: meal.total_kcal,
        total_protein_g: meal.total_protein_g,
        total_carbs_g: meal.total_carbs_g,
        total_fat_g: meal.total_fat_g,
        total_fiber_g: meal.total_fiber_g,
      });
      setConfirmDelete(false);
    }
  }, [meal]);

  if (!form) return null;

  const upd = (k: keyof EditableMeal, v: string | number) =>
    setForm({ ...form, [k]: v } as EditableMeal);

  const num = (k: keyof EditableMeal, label: string, max = 10000) => (
    <label className="block">
      <div className="mb-1 font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
        {label}
      </div>
      <input
        type="number"
        min={0}
        max={max}
        value={form[k] as number}
        onChange={(e) => upd(k, Math.max(0, Math.min(max, Number(e.target.value) || 0)))}
        className="w-full rounded-md border border-white/10 bg-white/[0.03] px-2 py-1.5 text-sm tabular-nums focus:border-brand/40 focus:outline-none"
      />
    </label>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-white/10 bg-base text-foreground">
        <DialogHeader>
          <DialogTitle>Edit meal log</DialogTitle>
          <DialogDescription>
            Correct AI mistakes. Insights and totals update instantly.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <label className="block">
            <div className="mb-1 font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
              Summary
            </div>
            <input
              value={form.summary}
              maxLength={280}
              onChange={(e) => upd("summary", e.target.value)}
              className="w-full rounded-md border border-white/10 bg-white/[0.03] px-2 py-1.5 text-sm focus:border-brand/40 focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            {num("total_kcal", "Calories", 20000)}
            {num("health_score", "Health score", 100)}
            {num("total_protein_g", "Protein (g)", 2000)}
            {num("total_carbs_g", "Carbs (g)", 2000)}
            {num("total_fat_g", "Fat (g)", 2000)}
            {num("total_fiber_g", "Fiber (g)", 2000)}
          </div>
        </div>

        <DialogFooter className="mt-2 gap-2 sm:justify-between">
          {!confirmDelete ? (
            <Button
              variant="ghost"
              onClick={() => setConfirmDelete(true)}
              className="text-red-300 hover:bg-red-500/10 hover:text-red-200"
            >
              Delete
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-red-300">Delete this log?</span>
              <Button
                size="sm"
                variant="destructive"
                disabled={deleting}
                onClick={() => onDelete(form.id)}
              >
                {deleting ? "Deleting…" : "Confirm"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
                Cancel
              </Button>
            </div>
          )}
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button disabled={saving} onClick={() => onSave(form)}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
