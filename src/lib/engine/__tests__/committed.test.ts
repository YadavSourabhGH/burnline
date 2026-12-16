import { describe, expect, it } from "vitest";
import { COMMITTED_CAPACITY_DISCOUNT, analyseLine } from "@/lib/engine/optimise";
import { makeLine } from "./helpers";

describe("committed capacity", () => {
  it("takes a flat 20% off whatever the other levers leave behind", () => {
    const result = analyseLine(
      makeLine({
        provider: "mistral",
        modelId: "mistral/ministral-3-8b",
        qualityRequirement: "cheapest",
        taskType: "classification",
      }),
    );
    const beforeCommit =
      result.currentMonthlyCost -
      result.levers
        .filter((lever) => lever.key !== "committed")
        .reduce((sum, lever) => sum + lever.monthlySavings, 0);
    const committed = result.levers.find((lever) => lever.key === "committed");
    expect(COMMITTED_CAPACITY_DISCOUNT).toBe(0.2);
    expect(committed?.monthlySavings).toBeCloseTo(beforeCommit * 0.2, 9);
    expect(result.recommendedMonthlyCost).toBeCloseTo(beforeCommit * 0.8, 9);
  });
});
