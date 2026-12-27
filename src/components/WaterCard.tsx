import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Card } from "@/components/AppShell";
import { listMyWater, logWater } from "@/lib/water.functions";
import { todayWaterMl, type WaterRow } from "@/lib/badges";

const QUICK = [
  { ml: 250, label: "Glass" },
  { ml: 500, label: "Bottle" },
  { ml: 750, label: "Large" },
];

export function WaterCard({ targetMl }: { targetMl: number }) {
  const qc = useQueryClient();
  const listFn = useServerFn(listMyWater);
  const logFn = useServerFn(logWater);

  const waterQ = useQuery({
    queryKey: ["water"],
    queryFn: () => listFn() as Promise<WaterRow[]>,
  });

  const addMut = useMutation({
    mutationFn: (ml: number) => logFn({ data: { amount_ml: ml } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["water"] }),
  });

  const water = waterQ.data ?? [];
  const ml = todayWaterMl(water);
  const pct = Math.min(100, Math.round((ml / targetMl) * 100));

  return (
    <Card label="hydration · today">
      <div className="flex items-end justify-between">
        <div>
          <div className="font-mono text-[10px] uppercase text-muted-foreground">water</div>
          <div className="mt-1 text-3xl font-semibold tabular-nums">
            {ml}
            <span className="ml-1 text-base text-muted-foreground">/ {targetMl} ml</span>
          </div>
        </div>
        <div className="rounded-full bg-sky-500/10 px-3 py-1 font-mono text-[10px] uppercase text-sky-300 ring-1 ring-sky-500/30">
          {pct}%
        </div>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/5">
        <div
          className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-300 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-4 flex gap-2">
        {QUICK.map((q) => (
          <button
            key={q.ml}
            onClick={() => addMut.mutate(q.ml)}
            disabled={addMut.isPending}
            className="flex-1 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-2 text-xs transition hover:bg-white/[0.06] disabled:opacity-50"
          >
            <div className="font-mono text-[10px] uppercase text-muted-foreground">{q.label}</div>
            <div className="text-sm font-semibold">+{q.ml}ml</div>
          </button>
        ))}
      </div>
    </Card>
  );
}
