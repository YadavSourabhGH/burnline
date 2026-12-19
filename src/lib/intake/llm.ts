import { isFreeModel, buildIntakeMessages } from "./prompt";

export type IntakeFailure =
  | "not_configured"
  | "paid_model_refused"
  | "too_long"
  | "budget_exhausted"
  | "provider_rate_limited"
  | "timeout"
  | "provider_error"
  | "invalid_json"
  | "truncated";

export interface IntakeExtraction {
  readonly ok: true;
  readonly raw: unknown;
  readonly model: string;
  readonly latencyMs: number;
}

export interface IntakeFailureResult {
  readonly ok: false;
  readonly reason: IntakeFailure;
  readonly detail?: string;
}

export type IntakeCallResult = IntakeExtraction | IntakeFailureResult;

/** Counts calls against the provider's daily ceiling. */
export interface RequestBudget {
  /** Returns true when this call is allowed, and records it. */
  tryConsume(): Promise<boolean>;
}

export class InMemoryBudget implements RequestBudget {
  private used = 0;
  constructor(private readonly limit: number) {}
  async tryConsume(): Promise<boolean> {
    if (this.used >= this.limit) return false;
    this.used += 1;
    return true;
  }
  get remaining(): number {
    return Math.max(0, this.limit - this.used);
  }
}

export interface IntakeClientConfig {
  readonly apiKey: string | undefined;
  readonly model: string;
  readonly budget: RequestBudget;
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
  readonly baseUrl?: string;
}

type ContentPart = string | { type?: string; text?: string };

interface ChatCompletionResponse {
  choices?: { message?: { content?: ContentPart | ContentPart[] }; finish_reason?: string }[];
  error?: { message?: string };
}

/** Some providers return content as an array of parts rather than a string. */
function contentToText(content: ContentPart | ContentPart[] | undefined): string | undefined {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return undefined;
  const text = content
    .map((part) => (typeof part === "string" ? part : (part.text ?? "")))
    .join("")
    .trim();
  return text.length > 0 ? text : undefined;
}

/** Strips fences and prose a model may add despite being told not to. */
export function extractJsonObject(text: string): unknown {
  const trimmed = text.trim();
  const withoutFences = trimmed.replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim();
  const start = withoutFences.indexOf("{");
  const end = withoutFences.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) throw new Error("no json object found");
  return JSON.parse(withoutFences.slice(start, end + 1));
}

/**
 * One call, no retries. A retry on a failing request doubles the cost of a
 * failure and the manual form is a better answer than a second guess.
 */
export function createIntakeClient(config: IntakeClientConfig) {
  const fetchImpl = config.fetchImpl ?? fetch;
  // The free model takes around 20 seconds on a real description, so the
  // ceiling is generous. It still exists: a hung request must not hang the page.
  const timeoutMs = config.timeoutMs ?? 40_000;
  const baseUrl = config.baseUrl ?? "https://openrouter.ai/api/v1/chat/completions";

  return {
    model: config.model,
    async extract(description: string): Promise<IntakeCallResult> {
      if (!config.apiKey) return { ok: false, reason: "not_configured" };
      if (!isFreeModel(config.model)) {
        // Fail closed: a paid model id would try to draw on a zero balance.
        return { ok: false, reason: "paid_model_refused", detail: config.model };
      }
      if (description.length > 1_200) return { ok: false, reason: "too_long" };

      const allowed = await config.budget.tryConsume();
      if (!allowed) return { ok: false, reason: "budget_exhausted" };

      const messages = buildIntakeMessages(description);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      const startedAt = Date.now();

      try {
        const response = await fetchImpl(baseUrl, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${config.apiKey}`,
          },
          body: JSON.stringify({
            model: config.model,
            temperature: 0,
            // Free models on this key often spend part of the budget on
            // reasoning tokens before they write the JSON, so the ceiling is
            // generous. It is still a ceiling: the provider bills nothing and
            // the daily request count, not the token count, is what runs out.
            max_tokens: 2_000,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: messages.system },
              { role: "user", content: messages.user },
            ],
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          const body = await response.text();
          // A 429 here is the provider throttling this model, not our own
          // daily counter running out: the two need different copy, because one
          // clears in a minute and the other clears tomorrow.
          const reason: IntakeFailure =
            response.status === 429 ? "provider_rate_limited" : "provider_error";
          return { ok: false, reason, detail: `${response.status} ${body.slice(0, 200)}` };
        }

        const payload = (await response.json()) as ChatCompletionResponse;
        const choice = payload.choices?.[0];
        const content = contentToText(choice?.message?.content);
        if (choice?.finish_reason === "length") {
          return { ok: false, reason: "truncated", detail: "model hit the token ceiling mid-JSON" };
        }
        if (!content) return { ok: false, reason: "provider_error", detail: "empty completion" };

        try {
          return { ok: true, raw: extractJsonObject(content), model: config.model, latencyMs: Date.now() - startedAt };
        } catch {
          return { ok: false, reason: "invalid_json", detail: content.slice(0, 200) };
        }
      } catch (error) {
        const aborted = error instanceof Error && error.name === "AbortError";
        return {
          ok: false,
          reason: aborted ? "timeout" : "provider_error",
          detail: error instanceof Error ? error.message : String(error),
        };
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

export type IntakeClient = ReturnType<typeof createIntakeClient>;
