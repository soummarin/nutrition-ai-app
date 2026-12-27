// Today's meals for someone who has not signed in, kept on this phone. The day opens on an example that
// the person clears in one tap; what they add themselves stays, and moves to their account at sign-in (lib/day.ts).
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

export type Meal = {
  id: string;
  name: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  at: string;
  example?: boolean;
};

export const TARGETS = { kcal: 2200, protein: 140, carbs: 250, fat: 70 } as const;

type Stored = { examplesCleared: boolean; meals: Meal[] };
type State = { loaded: boolean; examplesCleared: boolean; meals: Meal[] };

const KEY = "nm:day:v1";
let state: State = { loaded: false, examplesCleared: false, meals: [] };
let started = false;
let counter = 0;
const listeners = new Set<() => void>();

function startOfToday(): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function exampleMeals(): Meal[] {
  const now = Date.now();
  const floor = startOfToday() + 60_000;
  const at = (hoursAgo: number) => new Date(Math.max(floor, now - hoursAgo * 3_600_000)).toISOString();
  return [
    { id: "example-1", name: "Oats, banana & peanut butter", kcal: 430, protein: 18, carbs: 58, fat: 14, at: at(5), example: true },
    { id: "example-2", name: "Chicken, rice & salad", kcal: 610, protein: 46, carbs: 62, fat: 17, at: at(1.5), example: true },
  ];
}

function set(next: State) {
  state = next;
  for (const l of listeners) l();
}

function persist() {
  const stored: Stored = { examplesCleared: state.examplesCleared, meals: state.meals.filter((m) => !m.example) };
  void AsyncStorage.setItem(KEY, JSON.stringify(stored)).catch(() => {});
}

async function load() {
  let stored: Stored = { examplesCleared: false, meals: [] };
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) stored = JSON.parse(raw) as Stored;
  } catch {
    // Unreadable storage: start from the example day.
  }
  const today = startOfToday();
  const own = (stored.meals ?? []).filter((m) => new Date(m.at).getTime() >= today);
  // Meals the person added before the store finished loading are kept.
  const added = state.meals.filter((m) => !m.example);
  const meals = [...(stored.examplesCleared ? [] : exampleMeals()), ...own, ...added];
  set({ loaded: true, examplesCleared: Boolean(stored.examplesCleared), meals });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started) {
    started = true;
    void load();
  }
  return () => {
    listeners.delete(listener);
  };
}

export function useDay(): State {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

export function addMeal(input: { name: string; kcal: number; protein: number; carbs: number; fat: number }) {
  counter += 1;
  const meal: Meal = { ...input, id: `${Date.now()}-${counter}`, at: new Date().toISOString() };
  set({ ...state, meals: [...state.meals, meal] });
  persist();
}

/** Drops one meal from this phone, once it lives in the account. */
export function removeMeal(id: string) {
  set({ ...state, meals: state.meals.filter((m) => m.id !== id) });
  persist();
}

/** The meals the person added themselves on this phone, oldest first. */
export function ownMeals(): Meal[] {
  return state.meals.filter((m) => !m.example);
}

export function clearExamples() {
  set({ ...state, examplesCleared: true, meals: state.meals.filter((m) => !m.example) });
  persist();
}

export function totals(meals: Meal[]) {
  return meals.reduce(
    (a, m) => ({ kcal: a.kcal + m.kcal, protein: a.protein + m.protein, carbs: a.carbs + m.carbs, fat: a.fat + m.fat }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

export { parseAmount } from "./parse-amount";
