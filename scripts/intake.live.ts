import { describe, expect, it } from "vitest";
import { InMemoryBudget, createIntakeClient } from "@/lib/intake/llm";
import { validateIntake } from "@/lib/intake/schema";

const apiKey = process.env.OPENROUTER_API_KEY;

const CANDIDATES = [
  "z-ai/glm-5.3:free",
  "meta/muse-ember-1.1:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "google/gemma-4-31b-it:free",
];

const description =
  "We run a support chatbot on Claude Sonnet 5.5, about 400k messages a month. " +
  "Each prompt is roughly 1800 tokens because we paste our policy doc at the top, and the " +
  "answers are about 250 tokens. Quality is fine as it is. Maybe a third of the traffic is " +
  "overnight tickets that nobody reads until morning.";

describe.skipIf(!apiKey)("live intake against OpenRouter", () => {
  it("finds a free model that returns schema-valid lines", async () => {
    const report: string[] = [];
    for (const model of CANDIDATES) {
      const client = createIntakeClient({
        apiKey,
        model,
        budget: new InMemoryBudget(1),
        timeoutMs: 30_000,
      });
      const result = await client.extract(description);
      if (!result.ok) {
        report.push(`${model}: FAIL ${result.reason} ${(result.detail ?? "").slice(0, 120)}`);
        continue;
      }
      const validated = validateIntake(result.raw);
      report.push(
        `${model}: ${validated.ok ? "OK" : "SCHEMA_FAIL"} in ${result.latencyMs}ms :: ` +
          JSON.stringify(result.raw).slice(0, 600),
      );
    }
    console.log(report.join("\n\n"));
    expect(report.some((line) => line.includes(": OK"))).toBe(true);
  }, 120_000);
});
