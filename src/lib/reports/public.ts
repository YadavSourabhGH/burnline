import type { Report } from "@/lib/engine/optimise";
import type { StoredReport } from "./types";

/**
 * The public shape of a report. A whitelist, not a redaction: fields are added
 * here deliberately, so a future column cannot leak because someone forgot to
 * strip it. Email and company live on the lead row, never on the report.
 */
export interface PublicReport {
  readonly id: string;
  readonly createdAt: string;
  readonly source: "manual" | "intake";
  readonly lines: readonly {
    readonly label: string | null;
    readonly requestsPerMonth: number;
    readonly avgInputTokens: number;
    readonly avgOutputTokens: number;
    readonly currentModelId: string;
    readonly recommendedModelId: string;
    readonly currentMonthlyCost: number;
    readonly recommendedMonthlyCost: number;
    readonly monthlySavings: number;
  }[];
  readonly totals: {
    readonly currentMonthlyCost: number;
    readonly optimisedMonthlyCost: number;
    readonly monthlySavings: number;
    readonly annualSavings: number;
    readonly savingsPct: number;
  };
  readonly verdict: string;
}

export function toPublicReport(stored: StoredReport): PublicReport {
  return {
    id: stored.id,
    createdAt: stored.createdAt,
    source: stored.source,
    lines: stored.snapshot.lines.map((line) => ({
      label: line.label,
      requestsPerMonth: line.requestsPerMonth,
      avgInputTokens: line.avgInputTokens,
      avgOutputTokens: line.avgOutputTokens,
      currentModelId: line.currentModelId,
      recommendedModelId: line.recommendedModelId,
      currentMonthlyCost: line.currentMonthlyCost,
      recommendedMonthlyCost: line.recommendedMonthlyCost,
      monthlySavings: line.monthlySavings,
    })),
    totals: {
      currentMonthlyCost: stored.snapshot.currentMonthlyCost,
      optimisedMonthlyCost: stored.snapshot.optimisedMonthlyCost,
      monthlySavings: stored.snapshot.monthlySavings,
      annualSavings: stored.snapshot.annualSavings,
      savingsPct: stored.snapshot.savingsPct,
    },
    verdict: stored.snapshot.verdict,
  };
}

/** Flattens a computed report into the row we store, so the page can render it without recomputing. */
export function toSnapshot(report: Report): StoredReport["snapshot"] {
  return {
    currentMonthlyCost: report.totals.currentMonthlyCost,
    optimisedMonthlyCost: report.totals.optimisedMonthlyCost,
    monthlySavings: report.totals.monthlySavings,
    annualSavings: report.totals.annualSavings,
    savingsPct: report.totals.savingsPct,
    verdict: report.verdict,
    lines: report.lines.map((line) => ({
      label: line.line.label ?? null,
      requestsPerMonth: line.line.requestsPerMonth,
      avgInputTokens: line.line.avgInputTokens,
      avgOutputTokens: line.line.avgOutputTokens,
      currentModelId: line.currentModelId,
      recommendedModelId: line.recommendedModelId,
      currentMonthlyCost: line.currentMonthlyCost,
      recommendedMonthlyCost: line.recommendedMonthlyCost,
      monthlySavings: line.monthlySavings,
    })),
  };
}
