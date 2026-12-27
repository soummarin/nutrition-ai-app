import { Card } from "@/components/AppShell";
import type { Badge } from "@/lib/badges";
import {
  Utensils,
  Flame,
  Zap,
  Trophy,
  Droplets,
  Waves,
  Target,
  Leaf,
  Scale,
  Award,
} from "lucide-react";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  utensils: Utensils,
  flame: Flame,
  zap: Zap,
  trophy: Trophy,
  droplets: Droplets,
  waves: Waves,
  target: Target,
  leaf: Leaf,
  scale: Scale,
};

export function BadgesStrip({
  badges,
  macroAdherence,
  mealStreak,
  waterStreak,
}: {
  badges: Badge[];
  macroAdherence: number;
  mealStreak: number;
  waterStreak: number;
}) {
  const earned = badges.filter((b) => b.earned).length;
  return (
    <Card label={`milestones · ${earned}/${badges.length} achieved`}>
      <div className="mb-4 grid grid-cols-3 gap-3 text-center">
        <Stat label="Meal streak" value={`${mealStreak}d`} accent="brand" />
        <Stat label="Water streak" value={`${waterStreak}d`} accent="sky" />
        <Stat label="Macro adherence" value={`${macroAdherence}%`} accent="amber" />
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
        {badges.map((b) => {
          const Icon = ICON_MAP[b.icon] ?? Award;
          return (
            <div
              key={b.id}
              title={`${b.name} — ${b.detail}${b.earned ? " (completed)" : ` (${b.progress}%)`}`}
              className={`relative flex flex-col items-center justify-center aspect-square rounded-xl border p-2 text-center transition ${
                b.earned
                  ? "border-brand/40 bg-brand/10 ring-1 ring-brand/30"
                  : "border-white/10 bg-white/[0.02] opacity-40 grayscale"
              }`}
            >
              <Icon className={`size-5 ${b.earned ? "text-brand" : "text-muted-foreground"}`} />
              <div className="mt-1 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                {b.name}
              </div>
              {!b.earned && (
                <div className="absolute inset-x-1 bottom-1 h-0.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full bg-brand/60" style={{ width: `${b.progress}%` }} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: "brand" | "sky" | "amber";
}) {
  const color =
    accent === "brand" ? "text-brand" : accent === "sky" ? "text-sky-300" : "text-amber-300";
  return (
    <div className="rounded-lg border border-white/5 bg-white/[0.02] p-2">
      <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className={`mt-0.5 font-mono text-lg font-semibold tabular-nums ${color}`}>{value}</div>
    </div>
  );
}
