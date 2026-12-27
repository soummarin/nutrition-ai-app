import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/AppShell";
import { getMyQuota, setMyTier } from "@/lib/quota.functions";
import { tierLabel, type Tier } from "@/lib/quota";

export function QuotaCard() {
  const qc = useQueryClient();
  const quotaFn = useServerFn(getMyQuota);
  const tierFn = useServerFn(setMyTier);
  const { data } = useQuery({
    queryKey: ["quota"],
    queryFn: () => quotaFn(),
    refetchInterval: 60_000,
  });
  const mut = useMutation({
    mutationFn: (t: Tier) => tierFn({ data: { tier: t } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["quota"] }),
  });

  const tier = (data?.tier ?? "free") as Tier;
  const used = data?.used ?? 0;
  const limit = data?.limit ?? 5;
  const unlimited = limit === -1;
  const pct = unlimited ? 100 : limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;

  return (
    <Card label={`AI quota · ${tierLabel(tier)}`}>
      <div className="flex items-baseline justify-between">
        <div>
          <div className="text-3xl font-semibold tabular-nums">
            {unlimited ? "∞" : Math.max(0, limit - used)}
          </div>
          <div className="text-xs text-muted-foreground">
            {unlimited ? "unlimited analyses today" : `analyses left today · ${used}/${limit}`}
          </div>
        </div>
        <div className="text-right">
          <div className="font-mono text-[9px] uppercase text-muted-foreground">tier</div>
          <select
            value={tier}
            onChange={(e) => mut.mutate(e.target.value as Tier)}
            className="mt-1 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-xs capitalize"
          >
            <option value="free">Free · 5/day</option>
            <option value="pro">Pro · 50/day</option>
            <option value="unlimited">Unlimited</option>
          </select>
        </div>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/5">
        <div
          className={`h-full rounded-full transition-all ${pct >= 100 ? "bg-red-400" : pct >= 80 ? "bg-amber-400" : "bg-brand"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {!unlimited && limit - used <= 1 && (
        <p className="mt-2 text-[11px] text-amber-300">
          Almost out — upgrade to Pro for 50/day.
        </p>
      )}
    </Card>
  );
}
