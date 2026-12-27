import { useMemo } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  ReferenceLine,
  Legend,
} from "recharts";
import type { MealRow, TargetProfile } from "@/lib/insights";

type Props = { meals: MealRow[]; profile: TargetProfile };

const DAY_MS = 86400000;

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function buildSeries(meals: MealRow[]) {
  const today = startOfDay(new Date()).getTime();
  const buckets: Array<{
    key: number;
    label: string;
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    health_sum: number;
    health_n: number;
  }> = [];
  for (let i = 6; i >= 0; i--) {
    const ts = today - i * DAY_MS;
    buckets.push({
      key: ts,
      label: new Date(ts).toLocaleDateString(undefined, { weekday: "short" }),
      kcal: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      health_sum: 0,
      health_n: 0,
    });
  }

  for (const m of meals) {
    const eaten = startOfDay(new Date(m.eaten_at)).getTime();
    const b = buckets.find((x) => x.key === eaten);
    if (b) {
      b.kcal += m.total_kcal || 0;
      b.protein += m.total_protein_g || 0;
      b.carbs += m.total_carbs_g || 0;
      b.fat += m.total_fat_g || 0;
      b.fiber += m.total_fiber_g || 0;
      if (m.health_score != null) {
        b.health_sum += m.health_score;
        b.health_n += 1;
      }
    }
  }

  return buckets.map((b) => ({
    label: b.label,
    kcal: b.kcal,
    protein: b.protein,
    carbs: b.carbs,
    fat: b.fat,
    fiber: b.fiber,
    health: b.health_n ? Math.round(b.health_sum / b.health_n) : null,
  }));
}

function TooltipBox({
  active,
  payload,
  label,
  target,
  unit = "",
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string; dataKey: string }>;
  label?: string;
  target?: number | null;
  unit?: string;
}) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-md border border-border bg-base/95 px-3 py-2 text-[11px] shadow-xl backdrop-blur">
      <div className="mb-1 font-mono uppercase tracking-widest text-muted-foreground">{label}</div>
      {payload.map((p) => {
        const dev =
          target != null && target > 0
            ? Math.round(((p.value - target) / target) * 100)
            : null;
        return (
          <div key={p.dataKey} className="flex items-center gap-2">
            <span className="size-2 rounded-full" style={{ background: p.color }} />
            <span className="capitalize text-muted-foreground">{p.name}</span>
            <span className="ms-auto font-mono tabular-nums">
              {p.value}
              {unit}
            </span>
            {dev != null && (
              <span
                className={`font-mono text-[10px] tabular-nums ${
                  Math.abs(dev) <= 10
                    ? "text-brand"
                    : dev > 0
                      ? "text-amber-400"
                      : "text-sky-400"
                }`}
              >
                {dev > 0 ? "+" : ""}
                {dev}%
              </span>
            )}
          </div>
        );
      })}
      {target != null && target > 0 && (
        <div className="mt-1 border-t border-border pt-1 font-mono text-[10px] text-muted-foreground">
          target {target}
          {unit}
        </div>
      )}
    </div>
  );
}

export function CalorieTrendChart({ meals, profile }: Props) {
  const data = useMemo(() => buildSeries(meals), [meals]);
  const target = profile.target_kcal ?? 0;
  return (
    <div role="region" aria-label="7-day calorie trend chart" className="h-56 w-full">
      <table className="sr-only">
        <caption>Daily calorie consumption for the last 7 days</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Calories</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <td>{d.label}</td>
              <td>{d.kcal} kcal</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
          <CartesianGrid stroke="var(--color-border)" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="var(--color-muted-foreground)"
            tick={{ fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            stroke="var(--color-muted-foreground)"
            tick={{ fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            width={40}
          />
          {target > 0 && (
            <ReferenceLine
              y={target}
              stroke="var(--brand)"
              strokeDasharray="4 4"
              strokeOpacity={0.6}
              label={{
                value: `target ${target}`,
                position: "insideTopRight",
                fontSize: 9,
                fill: "var(--color-muted-foreground)",
              }}
            />
          )}
          <Tooltip
            cursor={{ stroke: "var(--color-border)" }}
            content={<TooltipBox target={target} unit=" kcal" />}
          />
          <Line
            type="monotone"
            dataKey="kcal"
            name="Calories"
            stroke="var(--brand)"
            strokeWidth={2}
            dot={{ r: 3, fill: "var(--brand)" }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MacroBalanceChart({ meals, profile }: Props) {
  const data = useMemo(() => buildSeries(meals), [meals]);
  return (
    <div role="region" aria-label="7-day macronutrient balance chart" className="h-56 w-full">
      <table className="sr-only">
        <caption>Daily macronutrient breakdown for the last 7 days</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Protein</th>
            <th scope="col">Carbs</th>
            <th scope="col">Fats</th>
            <th scope="col">Fiber</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <td>{d.label}</td>
              <td>{d.protein}g</td>
              <td>{d.carbs}g</td>
              <td>{d.fat}g</td>
              <td>{d.fiber}g</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
          <CartesianGrid stroke="var(--color-border)" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="var(--color-muted-foreground)"
            tick={{ fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            stroke="var(--color-muted-foreground)"
            tick={{ fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            width={40}
          />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.03)" }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const targets: Record<string, number | null> = {
                protein: profile.target_protein_g,
                carbs: profile.target_carbs_g,
                fat: profile.target_fat_g,
                fiber: profile.target_fiber_g,
              };
              return (
                <div className="rounded-md border border-border bg-base/95 px-3 py-2 text-[11px] shadow-xl backdrop-blur">
                  <div className="mb-1 font-mono uppercase tracking-widest text-muted-foreground">
                    {label}
                  </div>
                  {payload.map((p) => {
                    const t = targets[p.dataKey as string];
                    const dev =
                      t && t > 0 ? Math.round(((Number(p.value) - t) / t) * 100) : null;
                    return (
                      <div key={p.dataKey} className="flex items-center gap-2">
                        <span className="size-2 rounded-full" style={{ background: p.color }} />
                        <span className="capitalize text-muted-foreground">{p.name}</span>
                        <span className="ms-auto font-mono tabular-nums">{p.value}g</span>
                        {dev != null && (
                          <span
                            className={`font-mono text-[10px] tabular-nums ${
                              Math.abs(dev) <= 10
                                ? "text-brand"
                                : dev > 0
                                  ? "text-amber-400"
                                  : "text-sky-400"
                            }`}
                          >
                            {dev > 0 ? "+" : ""}
                            {dev}%
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            }}
          />
          <Legend wrapperStyle={{ fontSize: 10 }} iconType="circle" />
          <Bar dataKey="protein" name="Protein" stackId="a" fill="var(--brand)" radius={[0, 0, 0, 0]} />
          <Bar dataKey="carbs" name="Carbs" stackId="a" fill="#60A5FA" />
          <Bar dataKey="fat" name="Fat" stackId="a" fill="#F59E0B" />
          <Bar dataKey="fiber" name="Fiber" stackId="a" fill="#A78BFA" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HealthScoreTrendChart({ meals }: { meals: MealRow[] }) {
  const data = useMemo(() => buildSeries(meals), [meals]);
  return (
    <div role="region" aria-label="7-day meal health score trend chart" className="h-56 w-full">
      <table className="sr-only">
        <caption>Daily average meal health score for the last 7 days</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Score</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <td>{d.label}</td>
              <td>{d.health ?? "N/A"} / 100</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
          <CartesianGrid stroke="var(--color-border)" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="var(--color-muted-foreground)"
            tick={{ fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            stroke="var(--color-muted-foreground)"
            tick={{ fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            width={40}
          />
          <ReferenceLine y={75} stroke="rgba(167,139,250,0.4)" strokeDasharray="4 4" />
          <Tooltip
            cursor={{ stroke: "var(--color-border)" }}
            content={<TooltipBox target={75} unit="/100" />}
          />
          <Line
            type="monotone"
            dataKey="health"
            name="Health"
            stroke="#A78BFA"
            strokeWidth={2}
            dot={{ r: 3, fill: "#A78BFA" }}
            activeDot={{ r: 5 }}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
