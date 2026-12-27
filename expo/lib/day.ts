// The day the Today screen shows, today or an earlier one: the account's meals and targets once signed in, this phone's own day before.
import { useEffect, useSyncExternalStore } from "react";

import { ApiError, createMeal, deleteMeal, getProfile, listMeals, saveGoals, type CreateMealInput, type GetProfileOutput, type SaveGoalsInput } from "./api.gen";
import * as device from "./day-store";
import { useSession } from "./supabase-auth";

export type Meal = device.Meal;
export type Targets = { kcal: number; protein: number; carbs: number; fat: number };
export type NewMeal = { name: string; kcal: number; protein: number; carbs: number; fat: number } & Pick<
  CreateMealInput,
  "healthScore" | "items"
>;

export type Goals = SaveGoalsInput;

type Account = {
  userId: string | null;
  /** Midnight at the start of the day shown, in milliseconds. */
  day: number;
  status: "idle" | "loading" | "ready" | "failed";
  meals: Meal[];
  /** Null until the person sets their goals. */
  targets: Targets | null;
  /** The measurements and goal the targets come from; null until the person sets them. */
  goals: Goals | null;
};

const listeners = new Set<() => void>();

function set(next: Account) {
  account = next;
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/** The day `days` away from `day`; whole calendar days, so a clock change does not shift it. */
export function shiftDay(day: number, days: number): number {
  const d = new Date(day);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

const signedOut = (): Account => ({
  userId: null,
  day: startOfToday().getTime(),
  status: "idle",
  meals: [],
  targets: null,
  goals: null,
});
let account: Account = signedOut();

type ApiMeal = Awaited<ReturnType<typeof createMeal>>;
const fromApi = (m: ApiMeal): Meal => ({
  id: m.id,
  name: m.name,
  kcal: m.kcal,
  protein: m.proteinG,
  carbs: m.carbsG,
  fat: m.fatG,
  at: m.eatenAt,
});

/** Moves what the person logged before signing in into their account; a meal that fails stays on the phone. */
async function moveDeviceMeals() {
  for (const meal of device.ownMeals()) {
    try {
      await createMeal({
        name: meal.name,
        kcal: meal.kcal,
        proteinG: meal.protein,
        carbsG: meal.carbs,
        fatG: meal.fat,
        eatenAt: meal.at,
      });
      device.removeMeal(meal.id);
    } catch {
      return;
    }
  }
}

const targetsOf = (t: GetProfileOutput["targets"]): Targets | null =>
  t ? { kcal: t.kcal, protein: t.proteinG, carbs: t.carbsG, fat: t.fatG } : null;

// A value this build does not know (see UNKNOWN_ENUM_VALUE) cannot be sent back, so the form starts empty.
const goalsOf = (g: GetProfileOutput["goals"]): Goals | null =>
  g && ![g.sex, g.activityLevel, g.goal].includes("__unknown__") ? (g as Goals) : null;

/** Reads the shown day's meals and the targets for the signed-in person. */
export async function refreshDay(userId: string, day = account.userId === userId ? account.day : startOfToday().getTime()) {
  const fresh = account.userId !== userId;
  const moved = fresh || account.day !== day;
  set({
    userId,
    day,
    status: moved || account.status !== "ready" ? "loading" : "ready",
    meals: moved ? [] : account.meals,
    targets: fresh ? null : account.targets,
    goals: fresh ? null : account.goals,
  });
  try {
    await moveDeviceMeals();
    const [list, profile] = await Promise.all([
      listMeals({ from: new Date(day).toISOString(), to: new Date(shiftDay(day, 1)).toISOString() }),
      getProfile(),
    ]);
    // An answer for a day or person no longer shown is dropped.
    if (account.userId !== userId || account.day !== day) return;
    set({
      userId,
      day,
      status: "ready",
      meals: list.meals.map(fromApi),
      targets: targetsOf(profile.targets),
      goals: goalsOf(profile.goals),
    });
  } catch {
    if (account.userId === userId && account.day === day) set({ ...account, status: "failed" });
  }
}

/** Deletes one meal, from the account or from this phone. Throws when the account's cannot be deleted. */
export async function deleteLoggedMeal(id: string, signedIn: boolean) {
  if (!signedIn) return device.removeMeal(id);
  try {
    await deleteMeal({ id });
  } catch (error) {
    // Already gone, for instance deleted on the website.
    if (!(error instanceof ApiError && error.status === 404)) throw error;
  }
  set({ ...account, meals: account.meals.filter((m) => m.id !== id) });
}

/** Saves the person's measurements and goal; the account works out the new targets. */
export async function updateGoals(goals: Goals) {
  const profile = await saveGoals(goals);
  set({ ...account, targets: targetsOf(profile.targets), goals: goalsOf(profile.goals) });
}

/** Logs a meal: to the account when signed in (throws when it cannot be saved), otherwise on this phone. */
export async function logMeal(meal: NewMeal, signedIn: boolean) {
  if (!signedIn) {
    device.addMeal({ name: meal.name, kcal: meal.kcal, protein: meal.protein, carbs: meal.carbs, fat: meal.fat });
    return;
  }
  const saved = await createMeal({
    name: meal.name,
    kcal: meal.kcal,
    proteinG: meal.protein,
    carbsG: meal.carbs,
    fatG: meal.fat,
    healthScore: meal.healthScore,
    items: meal.items,
  });
  const today = startOfToday().getTime();
  if (account.day === today) set({ ...account, meals: [fromApi(saved), ...account.meals] });
  // A new meal belongs to today, so an earlier day on screen gives way to it.
  else if (account.userId) void refreshDay(account.userId, today);
}

export type Day = {
  signedIn: boolean;
  /** False while the first read is still under way. */
  loaded: boolean;
  failed: boolean;
  meals: Meal[];
  targets: Targets;
  /** True when the targets are the app's starting figures, not the person's own. */
  starterTargets: boolean;
  retry: () => void;
  /** Midnight at the start of the day shown. */
  day: number;
  isToday: boolean;
  /** Shows another day; only an account keeps earlier days. */
  show: (day: number) => void;
  goals: Goals | null;
};

export function useDay(): Day {
  const { session, loading } = useSession();
  const userId = session?.user.id ?? null;
  const onDevice = device.useDay();
  const remote = useSyncExternalStore(subscribe, () => account, () => account);

  useEffect(() => {
    if (userId) void refreshDay(userId);
    else if (!loading && account.userId) set(signedOut());
  }, [userId, loading]);

  const today = startOfToday().getTime();
  if (!userId) {
    return {
      signedIn: false,
      loaded: onDevice.loaded && !loading,
      failed: false,
      meals: onDevice.meals,
      targets: device.TARGETS,
      starterTargets: true,
      retry: () => {},
      day: today,
      isToday: true,
      show: () => {},
      goals: null,
    };
  }
  const mine = remote.userId === userId;
  const day = mine ? remote.day : today;
  return {
    signedIn: true,
    loaded: mine && (remote.status === "ready" || remote.status === "failed"),
    failed: mine && remote.status === "failed",
    meals: mine ? remote.meals : [],
    targets: (mine && remote.targets) || device.TARGETS,
    starterTargets: !(mine && remote.targets),
    retry: () => void refreshDay(userId),
    day,
    isToday: day === today,
    show: (next) => void refreshDay(userId, Math.min(next, today)),
    goals: mine ? remote.goals : null,
  };
}
