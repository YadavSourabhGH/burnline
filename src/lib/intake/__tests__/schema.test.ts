import { describe, expect, it } from "vitest";
import { describeIntakeIssues, validateIntake } from "@/lib/intake/schema";

const validLine = {
  label: "support chat",
  provider: "openai",
  model: "openai/gpt-6.2-sol",
  requestsPerMonth: 400_000,
  avgInputTokens: 1_800,
  avgOutputTokens: 250,
  taskType: "chat",
  qualityRequirement: "good_enough",
  cacheablePrefixShare: 0.6,
  batchShare: 0,
  sources: { avgInputTokens: "inferred", cacheablePrefixShare: "inferred", requestsPerMonth: "stated" },
};

describe("intake validation", () => {
  it("accepts a well-formed extraction and reports which fields were inferred", () => {
    const result = validateIntake({ lines: [validLine] });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0]?.modelId).toBe("openai/gpt-6.2-sol");
    expect(result.inferred["lines.0"]).toEqual(["avgInputTokens", "cacheablePrefixShare"]);
  });

  it("rejects a model that is not in the price catalogue", () => {
    const result = validateIntake({ lines: [{ ...validLine, model: "openai/gpt-9-imaginary" }] });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues[0]?.path).toBe("lines.0.model");
    expect(describeIntakeIssues(result.issues)).toContain("Unknown model");
  });

  it("rejects a provider that does not own the model", () => {
    const result = validateIntake({ lines: [{ ...validLine, provider: "anthropic" }] });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues[0]?.path).toBe("lines.0.provider");
  });

  it("rejects shares outside 0 to 1 and non-positive volumes", () => {
    const result = validateIntake({
      lines: [{ ...validLine, cacheablePrefixShare: 1.4, requestsPerMonth: 0 }],
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues.map((issue) => issue.path)).toEqual(
      expect.arrayContaining(["lines.0.requestsPerMonth", "lines.0.cacheablePrefixShare"]),
    );
  });

  it("accepts numbers the model returned as strings", () => {
    const result = validateIntake({
      lines: [{ ...validLine, requestsPerMonth: "400000", avgInputTokens: "1800" }],
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines[0]?.requestsPerMonth).toBe(400_000);
  });

  it("drops fields the schema does not define", () => {
    const result = validateIntake({
      lines: [{ ...validLine, confidence: 0.91, nonsense: "ignore me" }],
      chit_chat: "hello",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(Object.keys(result.lines[0] ?? {})).not.toContain("confidence");
  });

  it("rejects an empty line list", () => {
    expect(validateIntake({ lines: [] }).ok).toBe(false);
  });
});
