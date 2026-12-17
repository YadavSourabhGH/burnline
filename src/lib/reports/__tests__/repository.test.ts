import { describe, expect, it } from "vitest";
import { InMemoryReportRepository } from "@/lib/reports/repository";
import { analyseWorkload } from "@/lib/engine/optimise";
import { toPublicReport, toSnapshot } from "@/lib/reports/public";
import { newReportId } from "@/lib/reports/id";
import type { WorkloadLine } from "@/lib/pricing/types";

const line: WorkloadLine = {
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

describe("report repository", () => {
  it("saves a report and reads it back by id", async () => {
    const repo = new InMemoryReportRepository();
    const snapshot = toSnapshot(analyseWorkload({ lines: [line] }));
    const saved = await repo.saveReport({ workload: [line], snapshot, source: "manual" });
    const loaded = await repo.getReport(saved.id);
    expect(loaded?.snapshot.monthlySavings).toBeCloseTo(snapshot.monthlySavings, 6);
    expect(loaded?.workload[0]?.modelId).toBe("anthropic/claude-sonnet-5.5");
  });

  it("returns null for an unknown id rather than throwing", async () => {
    const repo = new InMemoryReportRepository();
    expect(await repo.getReport("doesnotexist")).toBeNull();
  });

  it("records a lead against a report and tracks its email status", async () => {
    const repo = new InMemoryReportRepository();
    const snapshot = toSnapshot(analyseWorkload({ lines: [line] }));
    const saved = await repo.saveReport({ workload: [line], snapshot, source: "intake" });
    const lead = await repo.saveLead({
      reportId: saved.id,
      email: "lead@example.com",
      company: "Acme",
      role: "Eng lead",
      spendBand: "1k-5k",
    });
    expect(lead.emailStatus).toBe("pending");
    await repo.markLeadEmail(lead.id, "sent");
    expect(repo.allLeads()[0]?.emailStatus).toBe("sent");
  });

  it("counts only the rows that consumed budget, not the diagnostic ones", async () => {
    const repo = new InMemoryReportRepository();
    await repo.recordLlmAttempt("ip-a", "attempt");
    await repo.recordLlmAttempt("ip-a", "provider_rate_limited");
    await repo.recordLlmAttempt("ip-b", "attempt");
    // Two calls were made, so two units of the allowance are gone. The failure
    // row is for diagnostics and must not eat a third.
    expect(await repo.countLlmAttemptsToday()).toBe(2);
    expect(await repo.countLlmAttemptsForIp("ip-a", 60)).toBe(1);
    expect(await repo.countLlmAttemptsForIp("ip-c", 60)).toBe(0);
  });

  it("gives report ids that are short, lowercase and unambiguous", () => {
    const ids = new Set(Array.from({ length: 200 }, () => newReportId()));
    expect(ids.size).toBe(200);
    for (const id of ids) {
      expect(id).toHaveLength(10);
      expect(id).toMatch(/^[23456789abcdefghjkmnpqrstuvwxyz]{10}$/);
    }
  });
});

describe("public report payload", () => {
  it("carries the numbers a shared report needs", async () => {
    const repo = new InMemoryReportRepository();
    const report = analyseWorkload({ lines: [line] });
    const saved = await repo.saveReport({ workload: [line], snapshot: toSnapshot(report), source: "manual" });
    const publicReport = toPublicReport(saved);
    expect(publicReport.totals.monthlySavings).toBeCloseTo(report.totals.monthlySavings, 6);
    expect(publicReport.lines[0]?.requestsPerMonth).toBe(400_000);
    expect(publicReport.verdict).toBe(report.verdict);
  });

  it("has no field that could carry an email or a company name", async () => {
    const repo = new InMemoryReportRepository();
    const saved = await repo.saveReport({
      workload: [line],
      snapshot: toSnapshot(analyseWorkload({ lines: [line] })),
      source: "manual",
    });
    const serialised = JSON.stringify(toPublicReport(saved));
    expect(serialised).not.toMatch(/email|company|@/i);
  });
});
