# Tests

67 tests in 15 files. No database, no network, no mocks of the engine: the cost engine is pure functions over the price catalogue, and everything that talks to a service sits behind an interface with a fake.

```bash
npm install
npm test          # vitest run, about 2 seconds
npm run typecheck # tsc --noEmit
npm run lint      # eslint
```

## Cost engine (19 tests, 7 files)

### `src/lib/engine/__tests__/baseline.test.ts` (2)
What the current bill is. Prices a request from published rates and the month from 100,000 of them ($900 on GPT-6.2 Sol); scales linearly with volume.

### `src/lib/engine/__tests__/downgrade.test.ts` (5)
The right-size lever. Swaps a frontier model for the cheapest one that clears a "good enough" bar ($3,600 to $60); still finds a cheaper frontier model when frontier quality is required; refuses to recommend a model that costs more than the one in use; flags a same-tier swap with a 5x or larger price gap; flags a two-tier drop and names the knob to turn.

### `src/lib/engine/__tests__/caching.test.ts` (4)
The prompt caching lever. Blends cache-read price with the write premium on misses (effective $1.004 per million input on GPT-6.2 Sol at a 60% prefix); charges nothing extra for implicit caching; warns when the recommended model cannot cache at all; reports no saving for a model with no cache price.

### `src/lib/engine/__tests__/batch.test.ts` (2)
The batch lever. Discounts only the share of traffic that can wait; follows the recommended model's batch policy rather than the original's.

### `src/lib/engine/__tests__/routing.test.ts` (2)
The routing lever. Moves 65% of classification traffic to the smallest model that works and lands on the exact expected number; explains why agentic traffic keeps the strong model.

### `src/lib/engine/__tests__/committed.test.ts` (1)
The committed-capacity lever. A flat 20% off whatever the other four levers leave, and the optimised total is exactly 80% of that remainder.

### `src/lib/engine/__tests__/no-double-count.test.ts` (3)
The one that matters most.
- **Adds up:** across a two-line workload, the five lever savings sum to exactly the headline saving.
- **Caching on the recommended model:** the caching saving equals the recommended model's arithmetic exactly, and is strictly smaller than the arithmetic on the model being replaced.
- **Batch and routing never overlap:** when everything can wait, routing is zero.

## Intake (19 tests, 3 files)

### `src/lib/intake/__tests__/schema.test.ts` (7)
Validation of the extraction. Accepts a well-formed payload and reports inferred fields; rejects an unknown model id; rejects a provider that does not own the model; rejects shares outside 0 to 1 and non-positive volumes; accepts numbers returned as strings; drops undefined fields; rejects an empty line list.

### `src/lib/intake/__tests__/llm.test.ts` (10)
The provider client. Every catalogue id is in the prompt; returns parsed JSON; refuses a paid model id without calling the provider (this is what makes the $0 cap a fact); stops at the daily ceiling; separates provider throttling from our own counter; reports invalid JSON; times out; reports truncation; reads array content; strips fences.

### `src/lib/intake/__tests__/messages.test.ts` (2)
Failure copy. Every failure has a sentence that offers a way forward; provider problems are not blamed on the visitor.

## Reports and storage (16 tests, 2 files)

### `src/lib/reports/__tests__/repository.test.ts` (7)
Save and read a report; an unknown id returns null rather than throwing; leads are recorded and their email status tracked; only rows that consumed budget are counted, not diagnostic rows; ids are short, lowercase, unambiguous and unique; the public payload carries the numbers a shared report needs; and it has no field that could carry an email or a company name.

### `src/lib/reports/__tests__/validate.test.ts` (9)
The payload the browser may send. Rejects unknown model ids, mismatched providers, negative volumes, more than eight lines and empty payloads; validates the lead email and the spend band.

## HTTP (5 tests, 1 file)

### `src/lib/http/__tests__/limits.test.ts` (5)
The intake limits as pure decisions: an ordinary request allowed; over-length refused before anything is spent; the sixth read in an hour refused; the account day exhausted refused with a message that says the form still works; the ceiling comes from configuration.

## Email (4 tests, 1 file)

### `src/lib/leads/__tests__/email.test.ts` (4)
No-op sender when no key is configured; the savings figure is in the subject; the Resend payload carries the right sender and recipient; a 422 comes back as a status rather than an exception, so lead capture cannot fail because email did.

## Form (4 tests, 1 file)

### `src/components/__tests__/workload-issues.test.ts` (4)
Passes a complete line; names the line and the problem when a request count is missing; refuses volumes beyond what the tool prices; catches a zero token count on either side.

## Checked by hand, not in `npm test`

- `scripts/audit.mjs` runs axe-core and overflow checks over eight states of the built app and writes the screenshots in `docs/screenshots/`. Last run: zero violations, zero overflow.
- `scripts/e2e.mjs` walks the whole product against a real database and a real model: plain-English intake, review, report, save, share page, OG image, lead capture.
- `scripts/intake.live.ts` runs the real prompt against real free models and asserts that one returns schema-valid output. Excluded from CI because it spends the provider's daily allowance.
- `scripts/dbcheck.mjs` and `scripts/migrate.mjs` for the database.

## What is not tested yet

Nothing on the main path. The gaps are the parts that need a browser: the share image's layout is checked by eye, and the copy is checked by reading it.
