import { describe, expect, it } from "vitest";
import { analyseLine } from "@/lib/engine/optimise";
import { makeLine } from "./helpers";

describe("right-sizing the model", () => {
  it("swaps a frontier model for the cheapest one that clears a good-enough bar", () => {
    const result = analyseLine(
      makeLine({ provider: "openai", modelId: "openai/gpt-6.3-astra", qualityRequirement: "good_enough" }),
    );
    const downgrade = result.levers.find((lever) => lever.key === "downgrade");
    expect(result.currentMonthlyCost).toBeCloseTo(3_600, 6);
    // Mistral Small 4 is the cheapest B-tier model that clears the bar.
    expect(result.recommendedModelId).toBe("mistral/mistral-small-4");
    expect(downgrade?.monthlySavings).toBeCloseTo(3_600 - 60, 6);
  });

  it("still finds a cheaper frontier model when frontier quality is required", () => {
    const result = analyseLine(
      makeLine({ provider: "openai", modelId: "openai/gpt-6.3-astra", qualityRequirement: "frontier" }),
    );
    // Gemini 4 Carbon is the cheapest frontier model on these volumes.
    expect(result.recommendedModelId).toBe("google/gemini-4-carbon");
    expect(result.modelChanged).toBe(true);
  });

  it("flags a same-tier swap with a huge price gap instead of calling it free money", () => {
    const result = analyseLine(
      makeLine({ provider: "anthropic", modelId: "anthropic/claude-sonnet-5.5", qualityRequirement: "good_enough" }),
    );
    expect(result.tierDrop).toBe(0);
    expect(result.warnings.join(" ")).toContain("price gap");
  });

  it("flags a two-tier drop and tells the user which knob to turn", () => {
    const result = analyseLine(
      makeLine({ provider: "openai", modelId: "openai/gpt-6.3-astra", taskType: "classification" }),
    );
    expect(result.tierDrop).toBeGreaterThanOrEqual(2);
    expect(result.warnings.join(" ")).toContain("must stay frontier");
  });

  it("does not recommend a model that costs more than the one already in use", () => {
    const result = analyseLine(
      makeLine({ provider: "groq", modelId: "groq/gpt-oss-20b", qualityRequirement: "frontier" }),
    );
    const downgrade = result.levers.find((lever) => lever.key === "downgrade");
    expect(downgrade?.monthlySavings).toBe(0);
    expect(result.modelChanged).toBe(false);
  });
});
