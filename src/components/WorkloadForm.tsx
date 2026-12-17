"use client";

import { MODELS, PROVIDER_LABELS } from "@/lib/pricing/catalog";
import type { Model, ProviderId, QualityRequirement, TaskType, WorkloadLine } from "@/lib/pricing/types";
import { TASK_TYPE_LABELS, TASK_TYPES, QUALITY_LABELS } from "@/lib/engine/tiers";
import { money, percent } from "@/lib/format";

const PROVIDERS = Object.keys(PROVIDER_LABELS) as ProviderId[];
const QUALITY_ORDER: readonly QualityRequirement[] = ["frontier", "good_enough", "cheapest"];

function modelsFor(provider: ProviderId): Model[] {
  return MODELS.filter((model) => model.provider === provider);
}

interface FieldProps {
  readonly id: string;
  readonly label: string;
  readonly hint?: string;
  readonly guessed?: boolean;
  readonly children: React.ReactNode;
}

function Field({ id, label, hint, guessed = false, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex items-center gap-2 text-sm font-medium text-neutral-800">
        {label}
        {guessed ? (
          <span className="rounded-full bg-[#fef3c7] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#92400e]">
            guessed
          </span>
        ) : null}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-xs leading-relaxed text-neutral-600">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Anything that would make the arithmetic meaningless rather than merely small. */
export function workloadIssues(lines: readonly WorkloadLine[]): string[] {
  const issues: string[] = [];
  lines.forEach((line, index) => {
    const name = line.label?.trim() || `Line ${index + 1}`;
    if (!Number.isFinite(line.requestsPerMonth) || line.requestsPerMonth < 1) {
      issues.push(`${name} needs at least one request a month.`);
    }
    if (line.requestsPerMonth > 500_000_000) {
      issues.push(`${name} is over 500 million requests a month, beyond what this tool prices.`);
    }
    if (!Number.isFinite(line.avgInputTokens) || line.avgInputTokens < 1) {
      issues.push(`${name} needs an average input length above zero.`);
    }
    if (!Number.isFinite(line.avgOutputTokens) || line.avgOutputTokens < 1) {
      issues.push(`${name} needs an average output length above zero.`);
    }
  });
  return issues;
}

const inputClass =
  "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 shadow-sm outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10";

interface WorkloadFormProps {
  readonly lines: readonly WorkloadLine[];
  readonly onChange: (lines: WorkloadLine[]) => void;
  readonly onSubmit: () => void;
  readonly busy?: boolean;
  /** Field names the intake model had to guess, per line index. */
  readonly inferred?: Record<number, string[]>;
}

export function WorkloadForm({ lines, onChange, onSubmit, busy = false, inferred = {} }: WorkloadFormProps) {
  const guessed = (index: number, field: string) => (inferred[index] ?? []).includes(field);
  function update(index: number, patch: Partial<WorkloadLine>) {
    onChange(lines.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  }

  function addLine() {
    const last = lines[lines.length - 1];
    if (!last) return;
    onChange([...lines, { ...last, id: `line-${lines.length + 1}`, label: `Workload ${lines.length + 1}` }]);
  }

  function removeLine(index: number) {
    if (lines.length === 1) return;
    onChange(lines.filter((_, i) => i !== index));
  }

  const issues = workloadIssues(lines);

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      {lines.map((line, index) => {
        const models = modelsFor(line.provider);
        const selected = MODELS.find((model) => model.id === line.modelId);
        return (
          <fieldset key={line.id} className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
            <legend className="bg-white px-2 text-sm font-semibold text-neutral-900">
              {line.label ?? `Workload ${index + 1}`}
            </legend>

            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <Field id={`${line.id}-label`} label="Name this line">
                <input
                  id={`${line.id}-label`}
                  className={inputClass}
                  value={line.label ?? ""}
                  onChange={(event) => update(index, { label: event.target.value })}
                  maxLength={60}
                />
              </Field>

              <Field id={`${line.id}-provider`} label="Provider">
                <select
                  id={`${line.id}-provider`}
                  className={inputClass}
                  value={line.provider}
                  onChange={(event) => {
                    const provider = event.target.value as ProviderId;
                    const first = modelsFor(provider)[0];
                    update(index, { provider, modelId: first ? first.id : line.modelId });
                  }}
                >
                  {PROVIDERS.map((provider) => (
                    <option key={provider} value={provider}>
                      {PROVIDER_LABELS[provider]}
                    </option>
                  ))}
                </select>
              </Field>

              <Field
                id={`${line.id}-model`}
                label="Model"
                guessed={guessed(index, "model")}
                hint={
                  selected
                    ? `${money(selected.pricing.inputPerMTok)} in / ${money(selected.pricing.outputPerMTok)} out per million tokens`
                    : undefined
                }
              >
                <select
                  id={`${line.id}-model`}
                  className={inputClass}
                  value={line.modelId}
                  onChange={(event) => update(index, { modelId: event.target.value })}
                >
                  {models.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.label} ({model.tier})
                    </option>
                  ))}
                </select>
              </Field>

              <Field id={`${line.id}-requests`} label="Requests per month" guessed={guessed(index, "requestsPerMonth")}>
                <input
                  id={`${line.id}-requests`}
                  type="number"
                  min={1}
                  step={1000}
                  className={inputClass}
                  value={line.requestsPerMonth}
                  onChange={(event) => update(index, { requestsPerMonth: Number(event.target.value) || 0 })}
                />
              </Field>

              <Field id={`${line.id}-in`} label="Average input tokens per request" guessed={guessed(index, "avgInputTokens")}>
                <input
                  id={`${line.id}-in`}
                  type="number"
                  min={1}
                  step={50}
                  className={inputClass}
                  value={line.avgInputTokens}
                  onChange={(event) => update(index, { avgInputTokens: Number(event.target.value) || 0 })}
                />
              </Field>

              <Field id={`${line.id}-out`} label="Average output tokens per request" guessed={guessed(index, "avgOutputTokens")}>
                <input
                  id={`${line.id}-out`}
                  type="number"
                  min={1}
                  step={10}
                  className={inputClass}
                  value={line.avgOutputTokens}
                  onChange={(event) => update(index, { avgOutputTokens: Number(event.target.value) || 0 })}
                />
              </Field>

              <Field id={`${line.id}-task`} label="What the requests do" guessed={guessed(index, "taskType")}>
                <select
                  id={`${line.id}-task`}
                  className={inputClass}
                  value={line.taskType}
                  onChange={(event) => update(index, { taskType: event.target.value as TaskType })}
                >
                  {TASK_TYPES.map((task) => (
                    <option key={task} value={task}>
                      {TASK_TYPE_LABELS[task]}
                    </option>
                  ))}
                </select>
              </Field>

              <Field id={`${line.id}-quality`} label="Quality bar" guessed={guessed(index, "qualityRequirement")}>
                <select
                  id={`${line.id}-quality`}
                  className={inputClass}
                  value={line.qualityRequirement}
                  onChange={(event) =>
                    update(index, { qualityRequirement: event.target.value as QualityRequirement })
                  }
                >
                  {QUALITY_ORDER.map((quality) => (
                    <option key={quality} value={quality}>
                      {QUALITY_LABELS[quality]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field
                id={`${line.id}-cache`}
                guessed={guessed(index, "cacheablePrefixShare")}
                label={`Repeated prefix: ${percent(line.cacheablePrefixShare)}`}
                hint="Share of the prompt that is the same every time, like a system prompt or a pasted policy document."
              >
                <input
                  id={`${line.id}-cache`}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(line.cacheablePrefixShare * 100)}
                  onChange={(event) => update(index, { cacheablePrefixShare: Number(event.target.value) / 100 })}
                  aria-valuetext={`${Math.round(line.cacheablePrefixShare * 100)} percent`}
                  className="h-11 w-full accent-neutral-900"
                />
              </Field>

              <Field
                id={`${line.id}-batch`}
                guessed={guessed(index, "batchShare")}
                label={`Can wait 24 hours: ${percent(line.batchShare)}`}
                hint="Share of requests where nobody is watching the clock, so they can go through a batch tier."
              >
                <input
                  id={`${line.id}-batch`}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(line.batchShare * 100)}
                  onChange={(event) => update(index, { batchShare: Number(event.target.value) / 100 })}
                  aria-valuetext={`${Math.round(line.batchShare * 100)} percent`}
                  className="h-11 w-full accent-neutral-900"
                />
              </Field>
            </div>

            {lines.length > 1 ? (
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => removeLine(index)}
                  className="min-h-11 rounded-lg px-2 text-sm font-medium text-neutral-600 underline underline-offset-4 hover:text-neutral-900"
                >
                  Remove this line
                </button>
              </div>
            ) : null}
          </fieldset>
        );
      })}

      {issues.length > 0 ? (
        <div role="alert" className="rounded-lg border border-[#c2410c] bg-[#fff7ed] px-4 py-3">
          <p className="text-sm font-semibold text-[#9a3412]">This needs two numbers before it adds up</p>
          <ul className="mt-1 list-disc pl-5 text-sm text-[#9a3412]">
            {issues.slice(0, 4).map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={busy || issues.length > 0}
          className="min-h-11 rounded-lg bg-neutral-900 px-6 py-3 text-sm font-semibold text-white hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? "Working it out…" : "Show me the savings"}
        </button>
        <button
          type="button"
          onClick={addLine}
          className="min-h-11 rounded-lg border border-neutral-400 px-5 py-3 text-sm font-semibold text-neutral-900 hover:border-neutral-900"
        >
          Add another line
        </button>
        <p className="max-w-sm text-xs leading-relaxed text-neutral-600">
          Nothing leaves your browser to calculate this. The maths runs here, on prices that carry a source and a
          date.
        </p>
      </div>
    </form>
  );
}
