# Tests

44 tests in 12 files. No database, no network, no mocks of the engine: the cost engine is pure functions over the price catalogue, so the tests are arithmetic with the expected numbers written out.

```bash
npm install
npm test          # vitest run, about 2 seconds
npm run typecheck # tsc --noEmit
```

## Engine tests (19)

### `src/lib/engine/__tests__/baseline.test.ts`
What the current bill is.
- Prices a request from published input and output rates on GPT-6.2 Sol, and the month from 100,000 of them ($900).
- Scales linearly with request volume on Claude Opus 5.5.

### `src/lib/engine/__tests__/downgrade.test.ts`
The right-size lever.
- Swaps GPT-6.3 Astra for Mistral Small 4 when the bar is "good enough", $3,600 down to $60.
- Still finds a cheaper frontier model (Gemini 4 Carbon) when the user insists on frontier quality.
- Refuses to recommend a model that costs more than the one already in use: a cheap Groq model with a frontier bar stays put and the saving is zero.
- Flags a same-tier swap with a 5x or larger price gap, because a tier table cannot see the capability gap that a 13x price difference usually implies.
- Flags a two-tier drop and names the knob to turn if the quality bar was a loose answer.

### `src/lib/engine/__tests__/caching.test.ts`
The prompt caching lever.
- Blends the cache-read price with the write premium on misses: GPT-6.2 Sol at a 60% cacheable prefix gives an effective $1.004 per million input tokens.
- Charges nothing extra for implicit caching (Gemini 4 Carbon has no write step).
- Warns when the recommended model cannot cache at all (Mistral Small 4), rather than silently reporting a zero saving.
- Reports no saving for a model with no cache price (GPT-OSS 120B on Groq).

### `src/lib/engine/__tests__/batch.test.ts`
The batch lever.
- Discounts only the share of traffic that can wait: half of 100,000 requests at $0.000375 each, 50% off, is $9.375.
- Follows the recommended model's batch policy rather than the original model's, which is why a Groq line can still produce a batch saving.

### `src/lib/engine/__tests__/routing.test.ts`
The routing lever.
- Moves 65% of classification traffic from Mistral Small 4 to Ministral 3 8B and lands on the exact expected number.
- Explains why agentic traffic keeps the strong model, and never reports a negative routing saving.

### `src/lib/engine/__tests__/committed.test.ts`
The committed-capacity lever.
- Takes a flat 20% off whatever the other four levers leave behind, and the optimised total is exactly 80% of that remainder.

### `src/lib/engine/__tests__/no-double-count.test.ts`
The one that matters most.
- **Adds up:** across a two-line workload, the five lever savings sum to exactly the headline saving, and the optimised total is exactly current minus savings. If any lever were priced on the wrong base, this fails.
- **Caching on the recommended model:** for a line moving from GPT-6.3 Astra to Gemini 4 Carbon, the caching saving equals the Gemini-based arithmetic exactly, and is strictly smaller than the Astra-based arithmetic. This is the double-count bug the ordering exists to prevent.
- **Batch and routing never overlap:** when 100% of traffic can wait, routing is zero, because there is no non-batched remainder to route.

## Intake tests (7)

### `src/lib/intake/__tests__/schema.test.ts`
Validation of the plain-English extraction, which is the only place an LLM is trusted.
- Accepts a well-formed extraction and reports which fields the model inferred rather than read.
- Rejects a model id that is not in the price catalogue.
- Rejects a provider that does not own the model (a valid id with the wrong provider).
- Rejects a cacheable share above 1 and a request count of zero, and names both paths.
- Accepts numbers returned as strings, because models do that.
- Drops fields the schema does not define.
- Rejects an empty line list.

## Intake client tests (10)

### `src/lib/intake/__tests__/llm.test.ts`
The one place an LLM is trusted, and everything that happens when it misbehaves.
- Puts every catalogue model id in the system prompt, so the model can only pick a real one.
- Returns the parsed object when the provider answers with JSON.
- Refuses a paid model id without calling the provider, which is what makes the $0 spend cap a fact.
- Stops at the daily request ceiling instead of calling the provider, and only calls once.
- Separates provider throttling (429) from our own daily counter, because one clears in a minute and the other clears tomorrow.
- Reports invalid JSON rather than passing it on.
- Times out rather than hanging the request, using a fake that honours the abort signal the way real fetch does.
- Reports a truncated completion instead of calling it invalid JSON.
- Reads content returned as an array of parts, because some providers do that.
- Strips markdown fences before parsing.

## Live check, deliberately outside CI

`scripts/intake.live.ts` runs the real prompt against real free models and asserts that at least one returns schema-valid output. It is excluded from `npm test` and from CI because it spends the provider's 50 a day allowance. Run it by hand:

```bash
OPENROUTER_API_KEY=... npx vitest run --config vitest.live.config.ts
```

Its last run, and what it found, is written up in [PROMPTS.md](./PROMPTS.md).

## Email tests (4)

### `src/lib/leads/__tests__/email.test.ts`
- Uses the no-op sender when no key is configured, and records the request.
- Puts the savings figure in the subject line.
- Posts to Resend with the configured sender and the right recipient.
- Returns a failure status on a 422 rather than throwing, so lead capture cannot fail because email did.

## Form validation tests (4)

### `src/components/__tests__/workload-issues.test.ts`
- Passes a complete line.
- Names the line and the problem when a request count is missing.
- Refuses volumes beyond what the tool prices.
- Catches a zero token count on either side.

## Not tests, but checked by hand

`scripts/audit.mjs` drives a headless Chromium over the built app in eight states: home, form, form at 375px, report, report at 375px, report at 200% text size, the no-savings report, and the empty report. For each it runs axe-core against WCAG 2.0 and 2.1 A and AA, measures horizontal overflow, counts undersized tap targets, and writes the screenshots in `docs/screenshots/`. Last run: zero violations, zero overflow in all eight states. It is how the visuals were checked, not part of `npm test`.

## What is not tested yet

The API routes, the report page and the OG image come with the features that need them. When they land they get route-level tests with a mocked provider, and the LLM fallback path gets one test per failure mode: timeout, invalid JSON, and valid JSON that fails the schema.
