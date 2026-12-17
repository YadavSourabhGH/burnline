/** Every limit the intake enforces, in one place so the docs and the code agree. */
export const INTAKE_LIMITS = {
  /** Characters of plain English accepted per submission. */
  maxDescriptionChars: 1_200,
  /** Per IP, in a rolling hour. */
  perIpPerHour: 5,
  /** Per IP, in a rolling day. */
  perIpPerDay: 30,
  /** Account-wide, per UTC day. The provider's free tier allows 50. */
  accountPerDay: Number(process.env.LLM_DAILY_REQUEST_BUDGET ?? 50),
} as const;

export interface LimitDecision {
  readonly allowed: boolean;
  readonly reason?: "too_long" | "ip_hourly" | "ip_daily" | "account_daily";
  readonly message: string;
}

/** Pure so the decision can be tested without a database or a request. */
export function decideIntake(input: {
  readonly descriptionChars: number;
  readonly ipLastHour: number;
  readonly ipToday: number;
  readonly accountToday: number;
  readonly limits?: typeof INTAKE_LIMITS;
}): LimitDecision {
  const limits = input.limits ?? INTAKE_LIMITS;
  if (input.descriptionChars > limits.maxDescriptionChars) {
    return {
      allowed: false,
      reason: "too_long",
      message: `That is over ${limits.maxDescriptionChars} characters. Shorten it, or use the form.`,
    };
  }
  if (input.ipLastHour >= limits.perIpPerHour) {
    return {
      allowed: false,
      reason: "ip_hourly",
      message: `That is ${limits.perIpPerHour} reads in an hour from here. The form does the same maths without waiting.`,
    };
  }
  if (input.ipToday >= limits.perIpPerDay) {
    return {
      allowed: false,
      reason: "ip_daily",
      message: `That is ${limits.perIpPerDay} reads today from here. The form does the same maths without waiting.`,
    };
  }
  if (input.accountToday >= limits.accountPerDay) {
    return {
      allowed: false,
      reason: "account_daily",
      message:
        "The free reading allowance for today is used up. The form does the same maths, and it does not need a model.",
    };
  }
  return { allowed: true, message: "" };
}
