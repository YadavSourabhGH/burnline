import { describe, expect, it } from "vitest";
import type { IntakeFailure } from "@/lib/intake/llm";
import { intakeFailureMessage } from "@/lib/intake/messages";

const ALL: IntakeFailure[] = [
  "not_configured",
  "paid_model_refused",
  "too_long",
  "budget_exhausted",
  "provider_rate_limited",
  "timeout",
  "provider_error",
  "invalid_json",
  "truncated",
];

describe("intake failure copy", () => {
  it("has a sentence for every failure, and every sentence offers a way forward", () => {
    for (const reason of ALL) {
      const message = intakeFailureMessage(reason);
      expect(message.length).toBeGreaterThan(30);
      expect(message.toLowerCase()).toMatch(/form|try again|shorten|switch/);
    }
  });

  it("does not blame the visitor for a provider problem", () => {
    expect(intakeFailureMessage("provider_rate_limited").toLowerCase()).not.toContain("you wrote");
    expect(intakeFailureMessage("timeout").toLowerCase()).not.toContain("invalid");
  });
});
