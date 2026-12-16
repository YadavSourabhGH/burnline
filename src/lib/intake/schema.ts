import { z } from "zod";
import { findModel } from "@/lib/pricing/catalog";
import type { ProviderId, QualityRequirement, TaskType, WorkloadLine } from "@/lib/pricing/types";

/**
 * The contract for the plain-English intake. The LLM returns exactly this
 * shape; nothing downstream trusts it until it has been through
 * `validateIntake`, which also checks that the model id exists in the price
 * catalogue and that the provider matches the model.
 *
 * `sources` is the LLM's own claim about each field: "stated" when the user
 * said it, "inferred" when the model filled it in. The UI shows inferred
 * fields with a marker so the user reviews them before any cost is calculated.
 */

export const PROVIDERS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
  "together",
] as const satisfies readonly ProviderId[];

export const TASK_TYPE_VALUES = [
  "chat",
  "classification",
  "summarisation",
  "codegen",
  "rag_qa",
  "agentic",
] as const satisfies readonly TaskType[];

export const QUALITY_VALUES = ["frontier", "good_enough", "cheapest"] as const satisfies readonly QualityRequirement[];

export const FIELD_SOURCES = ["stated", "inferred"] as const;
export type FieldSource = (typeof FIELD_SOURCES)[number];

/** Hard bounds. They exist to stop a bad extraction producing a fantasy bill. */
export const LIMITS = {
  requestsPerMonth: 500_000_000,
  tokensPerRequest: 2_000_000,
  lines: 8,
  labelChars: 120,
  notesChars: 600,
} as const;

export const intakeLineSchema = z.object({
  label: z.string().trim().max(LIMITS.labelChars).optional(),
  provider: z.enum(PROVIDERS),
  model: z.string().trim().min(1),
  requestsPerMonth: z.coerce.number().positive().max(LIMITS.requestsPerMonth),
  avgInputTokens: z.coerce.number().positive().max(LIMITS.tokensPerRequest),
  avgOutputTokens: z.coerce.number().positive().max(LIMITS.tokensPerRequest),
  taskType: z.enum(TASK_TYPE_VALUES),
  qualityRequirement: z.enum(QUALITY_VALUES),
  cacheablePrefixShare: z.coerce.number().min(0).max(1),
  batchShare: z.coerce.number().min(0).max(1),
  sources: z.record(z.string(), z.enum(FIELD_SOURCES)).optional(),
});

export const intakeSchema = z.object({
  lines: z.array(intakeLineSchema).min(1).max(LIMITS.lines),
  notes: z.string().trim().max(LIMITS.notesChars).optional(),
});

export type IntakeDraft = z.infer<typeof intakeSchema>;
export type IntakeDraftLine = z.infer<typeof intakeLineSchema>;

export interface IntakeIssue {
  readonly path: string;
  readonly message: string;
}

export type IntakeResult =
  | {
      readonly ok: true;
      readonly lines: WorkloadLine[];
      /** Field paths the model filled in rather than read from the user's words. */
      readonly inferred: Record<string, string[]>;
      readonly notes?: string;
    }
  | { readonly ok: false; readonly issues: IntakeIssue[] };

const TRACKED_FIELDS = [
  "model",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "cacheablePrefixShare",
  "batchShare",
] as const;

/**
 * Validates raw LLM output. Anything that fails here sends the user to the
 * manual form with the reasons, rather than into a cost calculation built on a
 * hallucinated model name.
 */
export function validateIntake(raw: unknown): IntakeResult {
  const parsed = intakeSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join(".") || "input",
        message: issue.message,
      })),
    };
  }

  const issues: IntakeIssue[] = [];
  const lines: WorkloadLine[] = [];
  const inferred: Record<string, string[]> = {};

  parsed.data.lines.forEach((draft, index) => {
    const path = `lines.${index}`;
    const model = findModel(draft.model);
    if (!model) {
      issues.push({ path: `${path}.model`, message: `Unknown model "${draft.model}".` });
      return;
    }
    if (model.provider !== draft.provider) {
      issues.push({
        path: `${path}.provider`,
        message: `Model "${draft.model}" belongs to ${model.provider}, not ${draft.provider}.`,
      });
      return;
    }

    lines.push({
      id: path,
      label: draft.label,
      provider: draft.provider,
      modelId: model.id,
      requestsPerMonth: draft.requestsPerMonth,
      avgInputTokens: draft.avgInputTokens,
      avgOutputTokens: draft.avgOutputTokens,
      taskType: draft.taskType,
      qualityRequirement: draft.qualityRequirement,
      cacheablePrefixShare: draft.cacheablePrefixShare,
      batchShare: draft.batchShare,
    });

    const sources = draft.sources ?? {};
    inferred[path] = TRACKED_FIELDS.filter((field) => sources[field] === "inferred");
  });

  if (issues.length > 0) return { ok: false, issues };

  return { ok: true, lines, inferred, notes: parsed.data.notes };
}

/** Human-readable fallback message for the manual form. */
export function describeIntakeIssues(issues: readonly IntakeIssue[]): string {
  const first = issues.slice(0, 3).map((issue) => `${issue.path}: ${issue.message}`);
  const extra = issues.length > 3 ? ` (and ${issues.length - 3} more)` : "";
  return `We could not turn that description into a workload we trust. ${first.join("; ")}${extra}. Fill the form in and the maths works the same.`;
}
