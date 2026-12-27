import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/AppShell";
import { getMacroAdjustment, applyMacroAdjustment } from "@/lib/macro-adjust.functions";

export function MacroAdjustCard() {
  const qc = useQueryClient();
  const getFn = useServerFn(getMacroAdjustment);
  const applyFn = useServerFn(applyMacroAdjustment);
  const { data, isLoading } = useQuery({
    queryKey: ["macro-adjust"],
    queryFn: () => getFn(),
  });
  const applyMut = useMutation({
    mutationFn: () => applyFn(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["macro-adjust"] });
    },
  });

  if (isLoading || !data) {
    return (
      <Card label="smart macro adjust">
        <div className="text-xs text-muted-foreground">Analyzing trend…</div>
      </Card>
    );
  }

  return (
    <Card
      label={`smart adjust · ${data.tone}`}
      action={
        data.targets ? (
          <button
            onClick={() => applyMut.mutate()}
            disabled={applyMut.isPending}
            className="rounded-full bg-brand/10 px-3 py-0.5 font-mono text-[9px] uppercase text-brand ring-1 ring-brand/30 hover:bg-brand/20"
          >
            {applyMut.isPending ? "applying…" : "apply"}
          </button>
        ) : undefined
      }
    >
      <p
        className={`text-xs ${
          data.tone === "good" ? "text-brand" : data.tone === "warn" ? "text-amber-300" : "text-muted-foreground"
        }`}
      >
        {data.reason}
      </p>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <Mini label="trend" value={data.weeklyTrendKg === null ? "—" : `${data.weeklyTrendKg.toFixed(2)}kg/wk`} />
        <Mini label="avg kcal" value={data.avgKcal ? `${data.avgKcal}` : "—"} />
        <Mini
          label="suggest"
          value={data.deltaKcal === 0 ? "hold" : `${data.deltaKcal > 0 ? "+" : ""}${data.deltaKcal}`}
          accent={data.deltaKcal !== 0}
        />
      </div>
    </Card>
  );
}

function Mini({ label, value, accent }: { label: string; value: string | number; accent?: boolean }) {
  return (
    <div className={`rounded-lg border px-2 py-1.5 ${accent ? "border-brand/30 bg-brand/10" : "border-white/5 bg-white/[0.02]"}`}>
      <div className="font-mono text-[9px] uppercase text-muted-foreground">{label}</div>
      <div className={`mt-0.5 text-sm font-semibold tabular-nums ${accent ? "text-brand" : ""}`}>{value}</div>
    </div>
  );
}
