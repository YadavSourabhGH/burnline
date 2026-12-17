import { getPool } from "@/lib/db/client";
import { newReportId } from "./id";
import type {
  LeadInput,
  ReportRepository,
  SaveReportInput,
  SavedLead,
  StoredReport,
} from "./types";

/**
 * In-memory repository. Used by the tests, and by the app when DATABASE_URL is
 * unset so a clone runs without a database. It is not durable and says so in
 * the UI footer when it is in use.
 */
export class InMemoryReportRepository implements ReportRepository {
  private readonly reports = new Map<string, StoredReport>();
  private readonly leads: (SavedLead & { ipHash?: string })[] = [];
  private attempts: { at: number; ipHash: string; outcome: string }[] = [];

  async saveReport(input: SaveReportInput): Promise<StoredReport> {
    const stored: StoredReport = {
      id: newReportId(),
      createdAt: new Date().toISOString(),
      source: input.source,
      workload: input.workload,
      snapshot: input.snapshot,
    };
    this.reports.set(stored.id, stored);
    return stored;
  }

  async getReport(id: string): Promise<StoredReport | null> {
    return this.reports.get(id) ?? null;
  }

  async saveLead(input: LeadInput): Promise<SavedLead> {
    const lead: SavedLead = {
      id: String(this.leads.length + 1),
      reportId: input.reportId,
      email: input.email,
      emailStatus: "pending",
    };
    this.leads.push(lead);
    return lead;
  }

  async markLeadEmail(leadId: string, status: string): Promise<void> {
    const lead = this.leads.find((item) => item.id === leadId);
    if (lead) Object.assign(lead, { emailStatus: status });
  }

  async recordLlmAttempt(ipHash: string, outcome: string): Promise<void> {
    this.attempts.push({ at: Date.now(), ipHash, outcome });
  }

  async countLlmAttemptsToday(): Promise<number> {
    const start = new Date();
    start.setUTCHours(0, 0, 0, 0);
    return this.attempts.filter((attempt) => attempt.outcome === "attempt" && attempt.at >= start.getTime())
      .length;
  }

  async countLlmAttemptsForIp(ipHash: string, windowMinutes: number): Promise<number> {
    const since = Date.now() - windowMinutes * 60_000;
    return this.attempts.filter(
      (attempt) => attempt.outcome === "attempt" && attempt.ipHash === ipHash && attempt.at >= since,
    ).length;
  }

  /** Test helper: the leads captured so far. */
  allLeads(): readonly SavedLead[] {
    return this.leads;
  }
}

/** Postgres repository. One query per method, no ORM, no migration framework. */
export class PostgresReportRepository implements ReportRepository {
  async saveReport(input: SaveReportInput): Promise<StoredReport> {
    const pool = getPool();
    if (!pool) throw new Error("DATABASE_URL is not set");
    const id = newReportId();
    const { rows } = await pool.query<{ created_at: Date }>(
      `insert into reports (id, source, workload, snapshot)
       values ($1, $2, $3::jsonb, $4::jsonb)
       returning created_at`,
      [id, input.source, JSON.stringify(input.workload), JSON.stringify(input.snapshot)],
    );
    const createdAt = rows[0]?.created_at ?? new Date();
    return {
      id,
      createdAt: createdAt.toISOString(),
      source: input.source,
      workload: input.workload,
      snapshot: input.snapshot,
    };
  }

  async getReport(id: string): Promise<StoredReport | null> {
    const pool = getPool();
    if (!pool) throw new Error("DATABASE_URL is not set");
    const { rows } = await pool.query<{
      id: string;
      created_at: Date;
      source: "manual" | "intake";
      workload: StoredReport["workload"];
      snapshot: StoredReport["snapshot"];
    }>(
      `select id, created_at, source, workload, snapshot from reports where id = $1 limit 1`,
      [id],
    );
    const row = rows[0];
    if (!row) return null;
    return {
      id: row.id,
      createdAt: row.created_at.toISOString(),
      source: row.source,
      workload: row.workload,
      snapshot: row.snapshot,
    };
  }

  async saveLead(input: LeadInput): Promise<SavedLead> {
    const pool = getPool();
    if (!pool) throw new Error("DATABASE_URL is not set");
    const { rows } = await pool.query<{ id: string; email_status: string }>(
      `insert into leads (report_id, email, company, role, spend_band)
       values ($1, $2, $3, $4, $5)
       returning id::text as id, email_status`,
      [input.reportId, input.email, input.company ?? null, input.role ?? null, input.spendBand ?? null],
    );
    const row = rows[0];
    if (!row) throw new Error("lead insert returned nothing");
    return { id: row.id, reportId: input.reportId, email: input.email, emailStatus: row.email_status };
  }

  async markLeadEmail(leadId: string, status: string): Promise<void> {
    const pool = getPool();
    if (!pool) throw new Error("DATABASE_URL is not set");
    await pool.query(`update leads set email_status = $2 where id = $1::bigint`, [leadId, status]);
  }

  async recordLlmAttempt(ipHash: string, outcome: string): Promise<void> {
    const pool = getPool();
    if (!pool) throw new Error("DATABASE_URL is not set");
    await pool.query(`insert into llm_calls (ip_hash, outcome) values ($1, $2)`, [ipHash, outcome]);
  }

  async countLlmAttemptsToday(): Promise<number> {
    const pool = getPool();
    if (!pool) throw new Error("DATABASE_URL is not set");
    const { rows } = await pool.query<{ count: string }>(
      `select count(*)::text as count from llm_calls
       where day = (now() at time zone 'utc')::date and outcome = 'attempt'`,
    );
    return Number(rows[0]?.count ?? 0);
  }

  async countLlmAttemptsForIp(ipHash: string, windowMinutes: number): Promise<number> {
    const pool = getPool();
    if (!pool) throw new Error("DATABASE_URL is not set");
    const { rows } = await pool.query<{ count: string }>(
      `select count(*)::text as count from llm_calls
       where ip_hash = $1 and outcome = 'attempt'
         and created_at >= now() - ($2 || ' minutes')::interval`,
      [ipHash, String(windowMinutes)],
    );
    return Number(rows[0]?.count ?? 0);
  }
}

let fallback: InMemoryReportRepository | undefined;

/**
 * Postgres when it is configured, in-memory otherwise. The API responses carry
 * `storage: "postgres" | "memory"` so a caller can tell which one it got.
 */
export function getRepository(): ReportRepository {
  const pool = getPool();
  if (pool) return new PostgresReportRepository();
  fallback = fallback ?? new InMemoryReportRepository();
  return fallback;
}

export function storageKind(): "postgres" | "memory" {
  return getPool() ? "postgres" : "memory";
}
