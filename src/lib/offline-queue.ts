// Background sync queue for meal saves captured while offline.
// Stored in localStorage; flushed when the browser regains connectivity.
const KEY = "nm:queue:meals:v1";
const STATUS_KEY = "nm:queue:status:v1";

export type QueuedMeal = {
  id: string; // local uuid
  queued_at: string;
  payload: {
    summary: string;
    health_score: number;
    totals: {
      kcal: number;
      protein_g: number;
      carbs_g: number;
      fat_g: number;
      fiber_g: number;
    };
    items: Array<{
      name: string;
      grams: number;
      kcal: number;
      protein_g: number;
      carbs_g: number;
      fat_g: number;
      fiber_g: number;
      confidence: number;
    }>;
    warnings: string[];
    eaten_at?: string;
  };
};

export type SyncStatus = {
  last_sync_at: string | null;
  last_error: string | null;
};

function read(): QueuedMeal[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]") as QueuedMeal[];
  } catch {
    return [];
  }
}

function write(q: QueuedMeal[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(q));
  window.dispatchEvent(new Event("nm:queue-change"));
}

export function getQueue(): QueuedMeal[] {
  return read();
}

export function queueLength(): number {
  return read().length;
}

export function getSyncStatus(): SyncStatus {
  if (typeof window === "undefined") return { last_sync_at: null, last_error: null };
  try {
    return JSON.parse(localStorage.getItem(STATUS_KEY) || "null") || {
      last_sync_at: null,
      last_error: null,
    };
  } catch {
    return { last_sync_at: null, last_error: null };
  }
}

function setStatus(s: Partial<SyncStatus>) {
  const cur = getSyncStatus();
  const next = { ...cur, ...s };
  localStorage.setItem(STATUS_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event("nm:queue-change"));
}

export function enqueueMeal(payload: QueuedMeal["payload"]): QueuedMeal {
  const now = new Date().toISOString();
  const item: QueuedMeal = {
    id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `q_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    queued_at: now,
    payload: { eaten_at: now, ...payload },
  };
  const q = read();
  q.push(item);
  write(q);
  return item;
}

export function removeQueued(id: string) {
  write(read().filter((q) => q.id !== id));
}

let flushing = false;

export type SaveFn = (args: { data: QueuedMeal["payload"] }) => Promise<unknown>;

export async function flushQueue(saveFn: SaveFn): Promise<{
  synced: number;
  failed: number;
}> {
  if (flushing || typeof navigator === "undefined" || !navigator.onLine) {
    return { synced: 0, failed: 0 };
  }
  flushing = true;
  let synced = 0;
  let failed = 0;
  try {
    const items = read();
    for (const item of items) {
      try {
        await saveFn({ data: { eaten_at: item.queued_at, ...item.payload } });
        removeQueued(item.id);
        synced += 1;
      } catch (e) {
        failed += 1;
        setStatus({ last_error: e instanceof Error ? e.message : String(e) });
        // stop on first failure to avoid hammering
        break;
      }
    }
    if (synced > 0) {
      setStatus({ last_sync_at: new Date().toISOString(), last_error: failed ? getSyncStatus().last_error : null });
    } else if (failed === 0) {
      setStatus({ last_error: null });
    }
  } finally {
    flushing = false;
  }
  return { synced, failed };
}

export function subscribeQueue(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => cb();
  window.addEventListener("nm:queue-change", handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener("nm:queue-change", handler);
    window.removeEventListener("storage", handler);
  };
}
