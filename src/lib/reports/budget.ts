import type { RequestBudget } from "@/lib/intake/llm";
import type { ReportRepository } from "./types";
import { INTAKE_LIMITS } from "@/lib/http/limits";

/**
 * The daily request budget, counted in Postgres rather than in memory, so a
 * serverless deploy cannot hand every cold start its own allowance.
 *
 * `tryConsume` records the attempt and returns whether it was under the limit.
 * The count only looks at rows marked "attempt", so the diagnostic rows written
 * for failures never eat into the allowance.
 */
export class RepositoryBudget implements RequestBudget {
  constructor(
    private readonly repo: ReportRepository,
    private readonly ipHash: string,
    private readonly limit: number = INTAKE_LIMITS.accountPerDay,
  ) {}

  async tryConsume(): Promise<boolean> {
    const used = await this.repo.countLlmAttemptsToday();
    if (used >= this.limit) return false;
    await this.repo.recordLlmAttempt(this.ipHash, "attempt");
    return true;
  }
}
