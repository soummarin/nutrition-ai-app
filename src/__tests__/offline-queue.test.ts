import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { localDay } from "../lib/dates";
import { enqueueMeal, flushQueue, queueLength } from "../lib/offline-queue";

const meal = {
  summary: "Soup",
  health_score: 80,
  totals: { kcal: 300, protein_g: 10, carbs_g: 40, fat_g: 8, fiber_g: 9 },
  items: [],
  warnings: [],
};

describe("meals saved offline", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", new EventTarget());
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("keep the time they were eaten, not the time they were sent", async () => {
    vi.useFakeTimers({ now: new Date("2026-03-01T12:00:00Z") });
    enqueueMeal(meal);
    vi.setSystemTime(new Date("2026-03-02T08:00:00Z"));
    const save = vi.fn(async () => {});
    expect(await flushQueue(save)).toEqual({ synced: 1, failed: 0 });
    expect(save).toHaveBeenCalledWith({ data: { ...meal, eaten_at: "2026-03-01T12:00:00.000Z" } });
    expect(queueLength()).toBe(0);
  });

  it("stay in the queue when sending fails", async () => {
    enqueueMeal(meal);
    await flushQueue(async () => {
      throw new Error("down");
    });
    expect(queueLength()).toBe(1);
  });
});

describe("localDay", () => {
  it("uses the reader's calendar, not UTC", () => {
    expect(localDay(new Date(2026, 0, 5, 0, 30))).toBe("2026-01-05");
    expect(localDay(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });
});
