import { describe, expect, it } from "vitest";
import { decideIntake } from "@/lib/http/limits";

const base = { descriptionChars: 400, ipLastHour: 0, ipToday: 0, accountToday: 0 };

describe("intake limits", () => {
  it("allows an ordinary request", () => {
    expect(decideIntake(base).allowed).toBe(true);
  });

  it("refuses a description over the character cap before anything is spent", () => {
    const decision = decideIntake({ ...base, descriptionChars: 1_201 });
    expect(decision.allowed).toBe(false);
    expect(decision.reason).toBe("too_long");
  });

  it("refuses the sixth read in an hour from one address", () => {
    const decision = decideIntake({ ...base, ipLastHour: 5 });
    expect(decision.reason).toBe("ip_hourly");
    expect(decision.message).toContain("form");
  });

  it("refuses when the account day is spent, and says the form still works", () => {
    const decision = decideIntake({ ...base, accountToday: 50 });
    expect(decision.reason).toBe("account_daily");
    expect(decision.message).toContain("does not need a model");
  });

  it("takes the account ceiling from the configured budget", () => {
    const decision = decideIntake({
      ...base,
      accountToday: 5,
      limits: { maxDescriptionChars: 1200, perIpPerHour: 5, perIpPerDay: 30, accountPerDay: 5 },
    });
    expect(decision.reason).toBe("account_daily");
  });
});
