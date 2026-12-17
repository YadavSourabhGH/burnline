import { z } from "zod";
import { findModel } from "@/lib/pricing/catalog";
import type { WorkloadLine } from "@/lib/pricing/types";

/**
 * What the browser is allowed to send us. The client's numbers are never
 * trusted: the route validates them, then recomputes the report on the server
 * before storing anything, so a tampered payload cannot become a stored figure.
 */
export const workloadLineSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().max(60).optional(),
  provider: z.enum(["openai", "anthropic", "google", "mistral", "deepseek", "groq", "together"]),
  modelId: z.string().min(1),
  requestsPerMonth: z.number().positive().max(500_000_000),
  avgInputTokens: z.number().positive().max(2_000_000),
  avgOutputTokens: z.number().positive().max(2_000_000),
  taskType: z.enum(["chat", "classification", "summarisation", "codegen", "rag_qa", "agentic"]),
  qualityRequirement: z.enum(["frontier", "good_enough", "cheapest"]),
  cacheablePrefixShare: z.number().min(0).max(1),
  batchShare: z.number().min(0).max(1),
});

export const workloadSchema = z.object({
  lines: z.array(workloadLineSchema).min(1).max(8),
  source: z.enum(["manual", "intake"]).optional(),
});

export type ParsedWorkload = { lines: WorkloadLine[]; source: "manual" | "intake" };

export function parseWorkload(raw: unknown):
  | { ok: true; value: ParsedWorkload }
  | { ok: false; issues: { path: string; message: string }[] } {
  const parsed = workloadSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join(".") || "input",
        message: issue.message,
      })),
    };
  }
  const issues: { path: string; message: string }[] = [];
  parsed.data.lines.forEach((line, index) => {
    const model = findModel(line.modelId);
    if (!model) {
      issues.push({ path: `lines.${index}.modelId`, message: `Unknown model "${line.modelId}".` });
      return;
    }
    if (model.provider !== line.provider) {
      issues.push({
        path: `lines.${index}.provider`,
        message: `"${line.modelId}" belongs to ${model.provider}, not ${line.provider}.`,
      });
    }
  });
  if (issues.length > 0) return { ok: false, issues };
  return {
    ok: true,
    value: { lines: parsed.data.lines as WorkloadLine[], source: parsed.data.source ?? "manual" },
  };
}

export const leadSchema = z.object({
  reportId: z.string().min(1).max(40),
  email: z.string().trim().email().max(200),
  company: z.string().trim().max(120).optional(),
  role: z.string().trim().max(120).optional(),
  spendBand: z.enum(["under-500", "500-2k", "2k-10k", "10k-plus"]).optional(),
});
