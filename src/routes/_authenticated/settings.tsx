import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AppShell, Card } from "@/components/AppShell";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { deleteMyAccount } from "@/lib/account.functions";
import { SkeletonCard, SkeletonList } from "@/components/ui/skeleton";
import { getMyProfile, updateProfile } from "@/lib/profile.functions";
import { computeTargets, type Activity, type Goal, type Sex } from "@/lib/nutrition";
import { logWeight, listWeights } from "@/lib/weight.functions";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings — NutriMind AI" },
      { name: "description", content: "Update goals and biometrics. TDEE and macro targets recalculate automatically." },
    ],
  }),
  component: SettingsPage,
});

const ACTIVITY: Activity[] = ["sedentary", "light", "moderate", "active", "very_active"];
const GOALS: Goal[] = ["lose", "maintain", "recomp", "gain"];

function SettingsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const fetchProfile = useServerFn(getMyProfile);
  const save = useServerFn(updateProfile);
  const { data: profile, isLoading } = useQuery({ queryKey: ["profile"], queryFn: () => fetchProfile() });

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
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "good" | "bad"; text: string } | null>(null);

  useEffect(() => {
    if (profile) {
      setForm({
        display_name: profile.display_name ?? "",
        sex: (profile.sex as Sex) ?? "male",
        age: profile.age ?? 30,
        height_cm: Number(profile.height_cm ?? 178),
        weight_kg: Number(profile.weight_kg ?? 76),
        activity_level: (profile.activity_level as Activity) ?? "moderate",
        goal: (profile.goal as Goal) ?? "recomp",
        diet: profile.diet ?? "",
      });
    }
  }, [profile]);

  const targets = useMemo(() => computeTargets(form), [form]);

  const onSave = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await save({ data: { ...form, diet: form.diet || null } });
      await qc.invalidateQueries({ queryKey: ["profile"] });
      setMsg({ tone: "good", text: "Profile updated — targets recalculated." });
      toast.success("Profile updated — targets recalculated");
    } catch (e) {
      const errText = e instanceof Error ? e.message : "Could not save";
      setMsg({ tone: "bad", text: errText });
      toast.error(errText);
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) {
    return (
      <AppShell>
        <div className="mx-auto max-w-3xl space-y-6">
          <SkeletonCard />
          <SkeletonList rows={2} />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl">
        <div className="mb-6">
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">profile · settings</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Calibration</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Edit goals and biometrics. TDEE and macros recalculate as you change values.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <Card label="biometrics & goals">
            <div className="space-y-4">
              <Field label="Display name">
                <input
                  value={form.display_name}
                  onChange={(e) => setForm({ ...form, display_name: e.target.value })}
                  className="w-full rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm focus:border-brand/40 focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </Field>

              <Field label="Biological sex">
                <div className="grid grid-cols-3 gap-2">
                  {(["male", "female", "other"] as Sex[]).map((s) => (
                    <Choice key={s} active={form.sex === s} onClick={() => setForm({ ...form, sex: s })}>
                      {s}
                    </Choice>
                  ))}
                </div>
              </Field>

              <div className="grid grid-cols-3 gap-3">
                <Slider label="Age" suffix="yrs" value={form.age} min={10} max={120} onChange={(v) => setForm({ ...form, age: v })} />
                <Slider label="Height" suffix="cm" value={form.height_cm} min={80} max={260} onChange={(v) => setForm({ ...form, height_cm: v })} />
                <Slider label="Weight" suffix="kg" step={0.5} value={form.weight_kg} min={25} max={400} onChange={(v) => setForm({ ...form, weight_kg: v })} />
              </div>

              <Field label="Activity level">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {ACTIVITY.map((a) => (
                    <Choice key={a} active={form.activity_level === a} onClick={() => setForm({ ...form, activity_level: a })}>
                      {a.replace("_", " ")}
                    </Choice>
                  ))}
                </div>
              </Field>

              <Field label="Goal">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {GOALS.map((g) => (
                    <Choice key={g} active={form.goal === g} onClick={() => setForm({ ...form, goal: g })}>
                      {g}
                    </Choice>
                  ))}
                </div>
              </Field>

              <Field label="Diet (optional)">
                <input
                  value={form.diet}
                  onChange={(e) => setForm({ ...form, diet: e.target.value })}
                  placeholder="e.g. vegetarian, halal, keto"
                  className="w-full rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm focus:border-brand/40 focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </Field>

              {msg && (
                <div
                  className={`rounded-lg border p-2.5 text-xs ${
                    msg.tone === "good"
                      ? "border-brand/30 bg-brand/10 text-brand"
                      : "border-red-500/30 bg-red-500/10 text-red-300"
                  }`}
                >
                  {msg.text}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  onClick={() => navigate({ to: "/dashboard" })}
                  className="rounded-full border border-white/10 px-4 py-2 text-sm text-muted-foreground transition hover:bg-white/5"
                >
                  Back
                </button>
                <button
                  onClick={onSave}
                  disabled={busy}
                  className="rounded-full bg-brand px-6 py-2 text-sm font-medium text-base ring-1 ring-brand transition hover:brightness-110 disabled:opacity-60"
                >
                  {busy ? "Saving…" : "Save & recalculate"}
                </button>
              </div>
            </div>
          </Card>

          <div className="space-y-4">
            <Card label="live targets · preview">
              <div className="space-y-3">
                <Stat label="BMR" value={`${targets.bmr_kcal} kcal`} />
                <Stat label="TDEE" value={`${targets.tdee_kcal} kcal`} />
                <Stat label="Target" value={`${targets.target_kcal} kcal`} highlight />
                <div className="my-2 h-px bg-white/5" />
                <Stat label="Protein" value={`${targets.target_protein_g} g`} color="var(--brand)" />
                <Stat label="Carbs" value={`${targets.target_carbs_g} g`} color="#60A5FA" />
                <Stat label="Fat" value={`${targets.target_fat_g} g`} color="#F59E0B" />
                <Stat label="Fiber" value={`${targets.target_fiber_g} g`} color="#A78BFA" />
              </div>
            </Card>
            <WeightLogCard />
          </div>
        </div>

        <DeleteAccountCard />
      </div>
    </AppShell>
  );
}

function DeleteAccountCard() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const remove = useServerFn(deleteMyAccount);
  const [open, setOpen] = useState(false);
  const mut = useMutation({
    mutationFn: () => remove(),
    onSuccess: async () => {
      await qc.cancelQueries();
      qc.clear();
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith("nm:cache:") || key.startsWith("nm:queue:")) localStorage.removeItem(key);
      }
      // The account is gone, so only this browser's session is left to clear.
      await supabase.auth.signOut({ scope: "local" });
      toast.success("Your account was deleted");
      navigate({ to: "/", replace: true });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Your account could not be deleted"),
  });

  return (
    <Card label="delete account" className="mt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-lg text-sm text-muted-foreground">
          Removes your account with its meals, photos, goals and recipes, here and in the phone app.
        </p>
        <AlertDialog open={open} onOpenChange={(next) => !mut.isPending && setOpen(next)}>
          <AlertDialogTrigger asChild>
            <button
              type="button"
              className="rounded-full border border-destructive/50 px-4 py-2 text-sm font-medium text-destructive transition hover:bg-destructive/10"
            >
              Delete account
            </button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                Everything stored for you is deleted for good. This cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={mut.isPending}>Cancel</AlertDialogCancel>
              <button
                type="button"
                disabled={mut.isPending}
                onClick={() => mut.mutate()}
                className="rounded-md bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground disabled:opacity-60"
              >
                {mut.isPending ? "Deleting…" : "Delete forever"}
              </button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </Card>
  );
}

function WeightLogCard() {
  const qc = useQueryClient();
  const logFn = useServerFn(logWeight);
  const listFn = useServerFn(listWeights);
  const { data } = useQuery({
    queryKey: ["weights"],
    queryFn: () => listFn() as Promise<{ id: string; weight_kg: number; logged_at: string }[]>,
  });
  const [val, setVal] = useState("");
  const mut = useMutation({
    mutationFn: (kg: number) => logFn({ data: { weight_kg: kg } }),
    onSuccess: () => {
      setVal("");
      qc.invalidateQueries({ queryKey: ["weights"] });
      qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["macro-adjust"] });
    },
  });
  const list = data ?? [];
  return (
    <Card label={`weight log · ${list.length} entries`}>
      <div className="flex gap-2">
        <input
          type="number"
          step="0.1"
          placeholder="today's weight (kg)"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          className="flex-1 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm focus:border-brand/40 focus:outline-none"
        />
        <button
          disabled={!val || mut.isPending}
          onClick={() => mut.mutate(Number(val))}
          className="rounded-full bg-brand px-4 py-2 text-sm text-base ring-1 ring-brand disabled:opacity-50"
        >
          Log
        </button>
      </div>
      {list.length > 0 && (
        <div className="mt-3 space-y-1">
          {list.slice(0, 6).map((w) => (
            <div key={w.id} className="flex justify-between text-xs">
              <span className="text-muted-foreground">
                {new Date(w.logged_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
              </span>
              <span className="font-mono tabular-nums">{Number(w.weight_kg).toFixed(1)} kg</span>
            </div>
          ))}
        </div>
      )}
      <p className="mt-3 text-[11px] text-muted-foreground">
        Smart macro adjust uses your last 28 days of weight + intake.
      </p>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      {children}
    </div>
  );
}

function Choice({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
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

function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix: string;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between">
        <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{label}</span>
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

function Stat({ label, value, highlight, color }: { label: string; value: string; highlight?: boolean; color?: string }) {
  return (
    <div className={`flex items-baseline justify-between rounded-lg border px-3 py-2 ${highlight ? "border-brand/30 bg-brand/10" : "border-white/5 bg-white/[0.02]"}`}>
      <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{label}</span>
      <span className="text-sm font-semibold tabular-nums" style={{ color: color ?? (highlight ? "var(--brand)" : undefined) }}>
        {value}
      </span>
    </div>
  );
}
