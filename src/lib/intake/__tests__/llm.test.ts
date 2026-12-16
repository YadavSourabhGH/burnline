import { describe, expect, it, vi } from "vitest";
import { InMemoryBudget, createIntakeClient, extractJsonObject } from "@/lib/intake/llm";
import { DEFAULT_INTAKE_MODEL, buildIntakeMessages } from "@/lib/intake/prompt";
import { MODELS } from "@/lib/pricing/catalog";

function clientWith(response: Partial<Response> | Error, overrides: { model?: string; budgetLimit?: number } = {}) {
  const fetchImpl = vi.fn(async () => {
    if (response instanceof Error) throw response;
    return response as Response;
  });
  const budget = new InMemoryBudget(overrides.budgetLimit ?? 10);
  const client = createIntakeClient({
    apiKey: "test-key",
    model: overrides.model ?? DEFAULT_INTAKE_MODEL,
    budget,
    fetchImpl: fetchImpl as unknown as typeof fetch,
  });
  return { client, fetchImpl, budget };
}

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as Response;
}

describe("intake client", () => {
  it("puts every catalogue model id in the system prompt", () => {
    const { system } = buildIntakeMessages("we run some chats");
    for (const model of MODELS) expect(system).toContain(model.id);
  });

  it("returns the parsed object when the provider answers with JSON", async () => {
    const { client } = clientWith(
      jsonResponse({ choices: [{ message: { content: '{"lines":[]}' } }] }),
    );
    const result = await client.extract("we run 10k chats a month on gpt-6.2-sol");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.raw).toEqual({ lines: [] });
  });

  it("refuses a paid model id without calling the provider", async () => {
    const { client, fetchImpl } = clientWith(jsonResponse({}), { model: "openai/gpt-6.2-sol" });
    const result = await client.extract("anything");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toBe("paid_model_refused");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("stops at the daily request ceiling instead of calling the provider", async () => {
    const { client, fetchImpl } = clientWith(jsonResponse({ choices: [{ message: { content: "{}" } }] }), {
      budgetLimit: 1,
    });
    const first = await client.extract("first");
    const second = await client.extract("second");
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(false);
    if (second.ok) return;
    expect(second.reason).toBe("budget_exhausted");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("separates provider throttling from our own daily counter", async () => {
    const { client } = clientWith(jsonResponse({ error: { message: "rate limited" } }, 429));
    const result = await client.extract("anything");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    // 429 is the provider, not us: it clears in a minute, not tomorrow.
    expect(result.reason).toBe("provider_rate_limited");
  });

  it("reports invalid JSON rather than passing it on", async () => {
    const { client } = clientWith(
      jsonResponse({ choices: [{ message: { content: "Sure! Here is your workload: 10k chats" } }] }),
    );
    const result = await client.extract("anything");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toBe("invalid_json");
  });

  it("times out rather than hanging the request", async () => {
    // A fake that honours the abort signal, the way real fetch does.
    const fetchImpl = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            const abort = new Error("aborted");
            abort.name = "AbortError";
            reject(abort);
          });
        }),
    ) as unknown as typeof fetch;
    const client = createIntakeClient({
      apiKey: "test-key",
      model: DEFAULT_INTAKE_MODEL,
      budget: new InMemoryBudget(10),
      fetchImpl,
      timeoutMs: 10,
    });
    const result = await client.extract("anything");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toBe("timeout");
  });

  it("reports a truncated completion instead of pretending the JSON was bad", async () => {
    const { client } = clientWith(
      jsonResponse({ choices: [{ message: { content: '{"lines":[{"model":"openai/gpt-6' }, finish_reason: "length" }] }),
    );
    const result = await client.extract("anything");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toBe("truncated");
  });

  it("reads content returned as an array of parts", async () => {
    const { client } = clientWith(
      jsonResponse({ choices: [{ message: { content: [{ type: "text", text: '{"lines":[]}' }] } }] }),
    );
    const result = await client.extract("anything");
    expect(result.ok).toBe(true);
  });

  it("strips markdown fences before parsing", () => {
    expect(extractJsonObject('```json\n{"lines":[{"a":1}]}\n```')).toEqual({ lines: [{ a: 1 }] });
  });
});
