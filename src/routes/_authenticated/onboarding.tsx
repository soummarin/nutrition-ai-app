import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AppShell, Card } from "@/components/AppShell";
import { saveOnboarding } from "@/lib/profile.functions";
import { computeTargets, type Activity, type Goal, type Sex } from "@/lib/nutrition";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({
    meta: [
      { title: "Calibrate — NutriMind AI" },
      { name: "description", content: "Set your biometrics and goals. NutriMind computes your TDEE and daily macro targets." },
    ],
  }),
  component: OnboardingPage,
});

const ACTIVITY: { v: Activity; label: string; sub: string }[] = [
  { v: "sedentary", label: "Sedentary", sub: "Desk job, little exercise" },
  { v: "light", label: "Light", sub: "1–3 sessions / week" },
  { v: "moderate", label: "Moderate", sub: "3–5 sessions / week" },
  { v: "active", label: "Active", sub: "6–7 sessions / week" },
  { v: "very_active", label: "Athlete", sub: "Twice-daily training" },
];

const GOALS: { v: Goal; label: string; sub: string }[] = [
  { v: "lose", label: "Lose fat", sub: "−20% deficit" },
  { v: "maintain", label: "Maintain", sub: "At TDEE" },
  { v: "recomp", label: "Recomp", sub: "Slight deficit + protein" },
  { v: "gain", label: "Gain muscle", sub: "+15% surplus" },
];

function OnboardingPage() {
  const save = useServerFn(saveOnboarding);
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [form, setForm] = useState({
    display_name: "",
    sex: "male" as Sex,
    age: 30,
    height_cm: 178,
    weight_kg: 76,
    activity_level: "moderate" as Activity,
    goal: "recomp" as Goal,
    diet: "",
  });

  const preview = useMemo(
    () =>
      computeTargets({
        sex: form.sex,
        age: form.age,
        height_cm: form.height_cm,
        weight_kg: form.weight_kg,
        activity_level: form.activity_level,
        goal: form.goal,
      }),
    [form],
  );

  const submit = async () => {
    setBusy(true);
    setErr(null);
    try {
      await save({ data: { ...form, diet: form.diet || null } });
      toast.success("Profile setup complete — welcome to your dashboard!");
      navigate({ to: "/dashboard" });
    } catch (e) {
      const errText = e instanceof Error ? e.message : "Could not save profile";
      setErr(errText);
      toast.error(errText);
    } finally {
      setBusy(false);
    }
  };

  const next = () => setStep((s) => Math.min(s + 1, 3));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl">
        <div className="mb-6">
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            calibration · step {step + 1} of 4
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
            {step === 0 && "Tell us about you"}
            {step === 1 && "Body composition"}
            {step === 2 && "Activity & goal"}
            {step === 3 && "Your daily targets"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {step < 3 ? "Used only to compute TDEE and macros. Edit anytime." : "Computed from Mifflin–St Jeor BMR × activity multiplier."}
          </p>

          <div className="mt-4 grid grid-cols-4 gap-1.5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={`h-1 rounded-full ${i <= step ? "bg-brand" : "bg-white/10"}`} />
            ))}
          </div>
        </div>

        <Card>
          {step === 0 && (
            <div className="space-y-4">
              <FieldText
                label="Display name"
                value={form.display_name}
                onChange={(v) => setForm({ ...form, display_name: v })}
                placeholder="Alex"
              />
              <div>
                <Lbl>Biological sex (for BMR)</Lbl>
                <div className="grid grid-cols-3 gap-2">
                  {(["male", "female", "other"] as Sex[]).map((s) => (
                    <Pill key={s} active={form.sex === s} onClick={() => setForm({ ...form, sex: s })}>
                      {s}
                    </Pill>
                  ))}
                </div>
              </div>
              <FieldNum label="Age" value={form.age} onChange={(v) => setForm({ ...form, age: v })} min={10} max={120} suffix="yrs" />
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <FieldNum label="Height" value={form.height_cm} onChange={(v) => setForm({ ...form, height_cm: v })} min={80} max={260} suffix="cm" />
              <FieldNum label="Weight" value={form.weight_kg} onChange={(v) => setForm({ ...form, weight_kg: v })} min={25} max={400} suffix="kg" step={0.5} />
              <FieldText
                label="Dietary preference (optional)"
                value={form.diet}
                onChange={(v) => setForm({ ...form, diet: v })}
                placeholder="e.g. omnivore, vegetarian, halal, keto"
              />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <Lbl>Activity level</Lbl>
                <div className="grid gap-2">
                  {ACTIVITY.map((a) => (
                    <RowChoice
                      key={a.v}
                      active={form.activity_level === a.v}
                      onClick={() => setForm({ ...form, activity_level: a.v })}
                      title={a.label}
                      sub={a.sub}
                    />
                  ))}
                </div>
              </div>
              <div>
                <Lbl>Primary goal</Lbl>
                <div className="grid gap-2 sm:grid-cols-2">
                  {GOALS.map((g) => (
                    <RowChoice
                      key={g.v}
                      active={form.goal === g.v}
                      onClick={() => setForm({ ...form, goal: g.v })}
                      title={g.label}
                      sub={g.sub}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Stat label="BMR" value={preview.bmr_kcal} unit="kcal" />
                <Stat label="TDEE" value={preview.tdee_kcal} unit="kcal" />
                <Stat label="Target" value={preview.target_kcal} unit="kcal" highlight />
                <Stat label="Protein" value={preview.target_protein_g} unit="g" color="var(--brand)" />
                <Stat label="Carbs" value={preview.target_carbs_g} unit="g" color="#60A5FA" />
                <Stat label="Fat" value={preview.target_fat_g} unit="g" color="#F59E0B" />
              </div>
              <div className="rounded-lg border border-white/5 bg-white/[0.02] p-3 font-mono text-[11px] text-muted-foreground">
                fiber target · {preview.target_fiber_g} g/day · 14g per 1000 kcal
              </div>
              {err && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-300">
                  {err}
                </div>
              )}
            </div>
          )}

          <div className="mt-6 flex items-center justify-between gap-2">
            <button
              onClick={back}
              disabled={step === 0}
              className="rounded-full border border-white/10 px-4 py-2 text-sm text-muted-foreground transition hover:bg-white/5 disabled:opacity-30"
            >
              Back
            </button>
            {step < 3 ? (
              <button
                onClick={next}
                disabled={step === 0 && !form.display_name.trim()}
                className="rounded-full bg-brand px-6 py-2 text-sm font-medium text-base ring-1 ring-brand transition hover:brightness-110 disabled:opacity-50"
              >
                Continue
              </button>
            ) : (
              <button
                onClick={submit}
                disabled={busy}
                className="rounded-full bg-brand px-6 py-2 text-sm font-medium text-base ring-1 ring-brand transition hover:brightness-110 disabled:opacity-60"
              >
                {busy ? "Saving…" : "Activate console →"}
              </button>
            )}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}

function Lbl({ children }: { children: React.ReactNode }) {
  return <div className="mb-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{children}</div>;
}

function FieldText({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="block">
      <Lbl>{label}</Lbl>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm focus:border-brand/40 focus:outline-none focus:ring-2 focus:ring-brand/20"
      />
    </label>
  );
}

function FieldNum({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
}) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <Lbl>{label}</Lbl>
        <span className="font-mono text-sm tabular-nums">
          {value}
          <span className="ml-1 text-xs text-muted-foreground">{suffix}</span>
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--brand)]"
      />
    </div>
  );
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      type="button"
      className={`rounded-lg border px-3 py-2 text-sm capitalize transition ${
        active ? "border-brand/40 bg-brand/10 text-brand" : "border-white/10 bg-white/[0.02] text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function RowChoice({ active, onClick, title, sub }: { active: boolean; onClick: () => void; title: string; sub: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-between rounded-lg border p-3 text-left transition ${
        active ? "border-brand/40 bg-brand/10" : "border-white/10 bg-white/[0.02] hover:bg-white/[0.04]"
      }`}
    >
      <div>
        <div className={`text-sm font-medium ${active ? "text-brand" : ""}`}>{title}</div>
        <div className="font-mono text-[10px] text-muted-foreground">{sub}</div>
      </div>
      <div className={`size-3 rounded-full ${active ? "bg-brand" : "bg-white/10"}`} />
    </button>
  );
}

function Stat({ label, value, unit, color, highlight }: { label: string; value: number; unit: string; color?: string; highlight?: boolean }) {
  return (
    <div className={`rounded-lg border p-3 ${highlight ? "border-brand/30 bg-brand/10" : "border-white/5 bg-white/[0.02]"}`}>
      <div className="font-mono text-[10px] uppercase text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums" style={{ color: color ?? (highlight ? "var(--brand)" : undefined) }}>
        {value}
        <span className="ml-1 text-xs text-muted-foreground">{unit}</span>
      </div>
    </div>
  );
}
