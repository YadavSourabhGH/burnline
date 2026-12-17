import { describe, expect, it } from "vitest";
import { leadSchema, parseWorkload } from "@/lib/reports/validate";

const line = {
  id: "line-1",
  label: "Support chat",
  provider: "anthropic",
  modelId: "anthropic/claude-sonnet-5.5",
  requestsPerMonth: 400_000,
  avgInputTokens: 1_800,
  avgOutputTokens: 250,
  taskType: "chat",
  qualityRequirement: "good_enough",
  cacheablePrefixShare: 0.6,
  batchShare: 0,
};

describe("workload payload", () => {
  it("accepts a well-formed payload and defaults the source to manual", () => {
    const parsed = parseWorkload({ lines: [line] });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.value.source).toBe("manual");
    expect(parsed.value.lines[0]?.modelId).toBe("anthropic/claude-sonnet-5.5");
  });

  it("rejects a model id that is not in the catalogue", () => {
    const parsed = parseWorkload({ lines: [{ ...line, modelId: "openai/gpt-9" }] });
    expect(parsed.ok).toBe(false);
    if (parsed.ok) return;
    expect(parsed.issues[0]?.message).toContain("Unknown model");
  });

  it("rejects a provider that does not own the model", () => {
    const parsed = parseWorkload({ lines: [{ ...line, provider: "openai" }] });
    expect(parsed.ok).toBe(false);
    if (parsed.ok) return;
    expect(parsed.issues[0]?.path).toBe("lines.0.provider");
  });

  it("rejects a negative volume rather than pricing it", () => {
    expect(parseWorkload({ lines: [{ ...line, requestsPerMonth: -5 }] }).ok).toBe(false);
  });

  it("rejects more than eight lines", () => {
    const lines = Array.from({ length: 9 }, (_, index) => ({ ...line, id: `line-${index}` }));
    expect(parseWorkload({ lines }).ok).toBe(false);
  });

  it("rejects an empty payload", () => {
    expect(parseWorkload({ lines: [] }).ok).toBe(false);
  });
});

describe("lead payload", () => {
  it("accepts an email and an optional company", () => {
    const parsed = leadSchema.safeParse({
      reportId: "abc234defg",
      email: "lead@example.com",
      company: "Acme",
      spendBand: "2k-10k",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects a malformed address", () => {
    expect(leadSchema.safeParse({ reportId: "abc234defg", email: "not-an-email" }).success).toBe(false);
  });

  it("rejects a spend band we did not offer", () => {
    expect(
      leadSchema.safeParse({ reportId: "abc234defg", email: "a@b.co", spendBand: "a lot" }).success,
    ).toBe(false);
  });
});
