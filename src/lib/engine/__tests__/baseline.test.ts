import { describe, expect, it } from "vitest";
import { getModel } from "@/lib/pricing/catalog";
import { costPerRequest, monthlyCost } from "@/lib/engine/cost";
import { makeLine } from "./helpers";

describe("baseline cost", () => {
  it("prices a request from published input and output rates", () => {
    const line = makeLine({ requestsPerMonth: 100_000, avgInputTokens: 2_000, avgOutputTokens: 500 });
    // 2000 in at $2/M = $0.004, 500 out at $10/M = $0.005
    expect(costPerRequest(getModel("openai/gpt-6.2-sol"), line)).toBeCloseTo(0.009, 10);
    expect(monthlyCost(getModel("openai/gpt-6.2-sol"), line)).toBeCloseTo(900, 6);
  });

  it("scales linearly with request volume", () => {
    const model = getModel("anthropic/claude-opus-5.5");
    const one = makeLine({ requestsPerMonth: 10_000, avgInputTokens: 1_000, avgOutputTokens: 1_000 });
    const two = makeLine({ requestsPerMonth: 20_000, avgInputTokens: 1_000, avgOutputTokens: 1_000 });
    expect(monthlyCost(model, one)).toBeCloseTo(240, 6);
    expect(monthlyCost(model, two)).toBeCloseTo(480, 6);
  });
});
