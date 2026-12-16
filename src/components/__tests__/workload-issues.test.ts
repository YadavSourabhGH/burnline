import { describe, expect, it } from "vitest";
import { workloadIssues } from "@/components/WorkloadForm";
import type { WorkloadLine } from "@/lib/pricing/types";

const base: WorkloadLine = {
  id: "line-1",
  label: "Support chat",
  provider: "openai",
  modelId: "openai/gpt-6.2-sol",
  requestsPerMonth: 250_000,
  avgInputTokens: 1_500,
  avgOutputTokens: 300,
  taskType: "chat",
  qualityRequirement: "good_enough",
  cacheablePrefixShare: 0.4,
  batchShare: 0,
};

describe("form validation", () => {
  it("passes a complete line", () => {
    expect(workloadIssues([base])).toEqual([]);
  });

  it("names the line and the problem when a number is missing", () => {
    const issues = workloadIssues([{ ...base, requestsPerMonth: 0 }]);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toContain("Support chat");
    expect(issues[0]).toContain("one request");
  });

  it("refuses volumes beyond what the tool prices", () => {
    const issues = workloadIssues([{ ...base, requestsPerMonth: 900_000_000 }]);
    expect(issues[0]).toContain("500 million");
  });

  it("catches a zero token count on either side", () => {
    const issues = workloadIssues([{ ...base, avgInputTokens: 0, avgOutputTokens: 0 }]);
    expect(issues).toHaveLength(2);
  });
});
