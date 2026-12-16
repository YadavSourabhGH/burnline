import type { CapabilityTier, QualityRequirement, TaskType } from "@/lib/pricing/types";

export const TASK_TYPES: readonly TaskType[] = [
  "chat",
  "classification",
  "summarisation",
  "codegen",
  "rag_qa",
  "agentic",
];

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  chat: "chat",
  classification: "classification / extraction",
  summarisation: "summarisation",
  codegen: "code generation",
  rag_qa: "RAG / Q&A",
  agentic: "agentic / multi-step",
};

export const TIER_LABELS: Record<CapabilityTier, string> = {
  S: "Frontier",
  A: "Strong",
  B: "Mid",
  C: "Small",
};

export const QUALITY_LABELS: Record<QualityRequirement, string> = {
  frontier: "must stay frontier",
  good_enough: "good enough",
  cheapest: "cheapest that works",
};

/**
 * Tiers that genuinely work for each task type. A "C" model does fine on
 * classification and summarisation and is a bad idea for agentic loops, so the
 * floor moves per task instead of being one global ranking.
 * Justification and benchmark sources: MODEL_TIERS.md.
 */
export const WORKS_TIERS: Record<TaskType, readonly CapabilityTier[]> = {
  chat: ["S", "A", "B"],
  classification: ["S", "A", "B", "C"],
  summarisation: ["S", "A", "B", "C"],
  codegen: ["S", "A", "B"],
  rag_qa: ["S", "A", "B", "C"],
  agentic: ["S", "A"],
};

/**
 * Which capability tiers clear the user's stated quality bar for a task.
 * "good_enough" drops the smallest tier: those models work, but they are the
 * "cheapest that works" answer, not the "I do not want to think about quality"
 * answer.
 */
export function eligibleTiers(
  requirement: QualityRequirement,
  task: TaskType,
): readonly CapabilityTier[] {
  const works = WORKS_TIERS[task];
  if (requirement === "frontier") return works.filter((tier) => tier === "S");
  if (requirement === "good_enough") return works.filter((tier) => tier !== "C");
  return works;
}

/**
 * Share of a task's traffic that is assumed simple enough to route to the
 * smallest model that works. These are judgment calls, documented in
 * MODEL_TIERS.md and shown in the UI next to the routing saving.
 */
export const ROUTING_SHARE: Record<TaskType, number> = {
  chat: 0.35,
  classification: 0.65,
  summarisation: 0.45,
  codegen: 0.2,
  rag_qa: 0.5,
  agentic: 0.15,
};

export const ROUTING_REASONS: Record<TaskType, string> = {
  chat: "Chat traffic has a long tail of greetings, follow-ups and formatting turns that a small model handles without a quality drop.",
  classification: "Most classification calls are easy; the small model only needs to be trusted on the ambiguous tail, which the split leaves on the bigger model.",
  summarisation: "Long documents often summarise to a template; a small model keeps up on the routine ones.",
  codegen: "Codegen keeps most traffic on the strong model because a wrong line is expensive; only short, low-risk edits get routed.",
  rag_qa: "Retrieved answers are mostly extraction from context, which a small model does well when the context is clean.",
  agentic: "Agentic loops keep almost everything on the strong model: one bad tool call costs more than the tokens saved.",
};

export const ROUTING_ASSUMPTION_NOTE =
  "Routing assumes a per-task split of traffic can go to the smallest model that works, with the rest left on the recommended model. The split is an assumption, not a measurement: it is shown with every routing saving so you can argue with it.";
