import type { WorkloadLine } from "@/lib/pricing/types";

export function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "line-1",
    provider: "openai",
    modelId: "openai/gpt-6.2-sol",
    requestsPerMonth: 100_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good_enough",
    cacheablePrefixShare: 0,
    batchShare: 0,
    ...overrides,
  };
}
