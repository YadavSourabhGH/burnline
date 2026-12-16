import { MODELS } from "@/lib/pricing/catalog";
import type { WorkloadLine } from "@/lib/pricing/types";

/**
 * The form survives a reload because the working set lives in localStorage,
 * not in component state. Versioned key so a shape change cannot resurrect a
 * half-parsed old payload.
 */
export const WORKLOAD_STORAGE_KEY = "burnline:workload:v1";

const FALLBACK_MODEL = MODELS.find((model) => model.id === "openai/gpt-6.2-sol") ?? MODELS[0];

export function newLine(id: string): WorkloadLine {
  if (!FALLBACK_MODEL) throw new Error("price catalogue is empty");
  return {
    id,
    label: "Workload 1",
    provider: FALLBACK_MODEL.provider,
    modelId: FALLBACK_MODEL.id,
    requestsPerMonth: 250_000,
    avgInputTokens: 1_500,
    avgOutputTokens: 300,
    taskType: "chat",
    qualityRequirement: "good_enough",
    cacheablePrefixShare: 0.4,
    batchShare: 0,
  };
}

export function loadWorkload(): WorkloadLine[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(WORKLOAD_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    const lines = parsed.filter(isWorkloadLine);
    return lines.length > 0 ? lines : null;
  } catch {
    return null;
  }
}

export function saveWorkload(lines: readonly WorkloadLine[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(WORKLOAD_STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // Private mode or a full quota: the form still works, it just will not persist.
  }
}

function isWorkloadLine(value: unknown): value is WorkloadLine {
  if (typeof value !== "object" || value === null) return false;
  const line = value as Record<string, unknown>;
  return (
    typeof line.id === "string" &&
    typeof line.modelId === "string" &&
    typeof line.requestsPerMonth === "number" &&
    typeof line.avgInputTokens === "number" &&
    typeof line.avgOutputTokens === "number" &&
    typeof line.taskType === "string" &&
    typeof line.qualityRequirement === "string" &&
    typeof line.cacheablePrefixShare === "number" &&
    typeof line.batchShare === "number"
  );
}

/**
 * A tiny external store over the saved workload, so pages can read it through
 * useSyncExternalStore instead of copying localStorage into state inside an
 * effect. That keeps the server render and the first client render identical.
 */
let cached: WorkloadLine[] | null = null;
let cachedRaw: string | null = null;
let loaded = false;
const listeners = new Set<() => void>();

function readSnapshot(): WorkloadLine[] | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(WORKLOAD_STORAGE_KEY);
  if (raw === cachedRaw && loaded) return cached;
  cachedRaw = raw;
  loaded = true;
  cached = loadWorkload();
  return cached;
}

export function subscribeWorkload(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getWorkloadSnapshot(): WorkloadLine[] | null {
  return readSnapshot();
}

/** Null on the server and during hydration, which is what avoids a mismatch. */
export function getWorkloadServerSnapshot(): WorkloadLine[] | null {
  return null;
}

export function setWorkload(lines: readonly WorkloadLine[]): void {
  saveWorkload(lines);
  cached = [...lines];
  cachedRaw = typeof window === "undefined" ? null : window.localStorage.getItem(WORKLOAD_STORAGE_KEY);
  loaded = true;
  for (const listener of listeners) listener();
}
