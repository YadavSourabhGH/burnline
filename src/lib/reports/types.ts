import type { WorkloadLine } from "@/lib/pricing/types";

export interface ReportSnapshot {
  readonly currentMonthlyCost: number;
  readonly optimisedMonthlyCost: number;
  readonly monthlySavings: number;
  readonly annualSavings: number;
  readonly savingsPct: number;
  readonly verdict: string;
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
}

export interface StoredReport {
  readonly id: string;
  readonly createdAt: string;
  readonly source: "manual" | "intake";
  readonly workload: readonly WorkloadLine[];
  readonly snapshot: ReportSnapshot;
}

export interface SaveReportInput {
  readonly workload: readonly WorkloadLine[];
  readonly snapshot: ReportSnapshot;
  readonly source: "manual" | "intake";
}

export interface LeadInput {
  readonly reportId: string;
  readonly email: string;
  readonly company?: string;
  readonly role?: string;
  readonly spendBand?: string;
}

export interface SavedLead {
  readonly id: string;
  readonly reportId: string;
  readonly email: string;
  readonly emailStatus: string;
}

export interface ReportRepository {
  saveReport(input: SaveReportInput): Promise<StoredReport>;
  getReport(id: string): Promise<StoredReport | null>;
  saveLead(input: LeadInput): Promise<SavedLead>;
  markLeadEmail(leadId: string, status: string): Promise<void>;
  recordLlmAttempt(ipHash: string, outcome: string): Promise<void>;
  countLlmAttemptsToday(): Promise<number>;
  countLlmAttemptsForIp(ipHash: string, windowMinutes: number): Promise<number>;
}
