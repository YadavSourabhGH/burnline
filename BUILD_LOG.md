# Build log

Five build days, 16 to 20 December 2026, submission on the 21st. Hours are the length of the working session, not a rounded-up figure, and the work was done with AI assistance for most of the typing, which RETRO.md covers in full.

## Day 1 — 2026-12-16

**Hours worked:** 1 (build session, AI-assisted)

**Shipped today:** The spine, because everything else depends on it. Next.js 16 App Router with TypeScript and Tailwind, strict mode on, `noUncheckedIndexedAccess` on. A price catalogue of 23 models across 7 providers, every rate read off the provider's own pricing page today, with the URL and the check date stored on each model. A deterministic cost engine that prices a workload and then applies five levers in a fixed order: right-size the model, prompt caching, batch pricing, routing the easy traffic, then Meterline's committed capacity at a flat 20%. A zod schema and validator for the plain-English intake, including a check that the model id exists and belongs to the provider the model claims. 24 tests, all passing, including one that proves the lever savings add up to the headline saving exactly and one that proves caching is priced on the recommended model rather than the one being replaced. CI running lint, type-check and tests on push. `PRICING_SOURCES.md` generated from the catalogue so a price cannot drift from its citation, and `MODEL_TIERS.md` with a source or an explicit "judgment call" on every one of the 23 placements.

**Also shipped, because the credentials arrived mid-session:** the intake client and the prompt, against the real provider rather than a mock. OpenRouter, pinned to a free model, with a request budget instead of a dollar budget, a 25 second ceiling, and a failure taxonomy that distinguishes our daily allowance from the provider throttling us. Validated against four free models with one real paragraph: three failed, one returned schema-valid JSON in 19.8 seconds with every guess marked as a guess. The full run, including the two bugs it exposed, is in PROMPTS.md.

**Learned:** Provider caching is not one feature. OpenAI charges a write premium that depends on the TTL ($10 per million for 30 minutes on Astra against $8 for a plain input token), Anthropic charges 1.25x input to write, Gemini only caches implicitly and charges nothing to write until 2027-01-12 when that changes to 1.25x, and Groq and Together do not cache at all. Modelling "prompt caching" as one discount would have been wrong by an order of magnitude in both directions. Also learned that the obvious implementation of the levers double counts: if caching savings are computed on the current model and the current model is about to be replaced, the number is fiction. That is why the engine prices each lever on the state the previous lever left behind, and why there is a test for it.

And learned that free-tier models are not interchangeable: of four tried, two were rate limited upstream, one spent its whole token budget thinking and never finished the JSON, and one worked. A tool that shopped for models at request time would have failed three times out of four.

**Stuck on:** The deploy token has not arrived, so there is no live URL and no Lighthouse score yet. And SWE-bench's leaderboard renders client-side, so I could not get a citable per-model table for codegen tiers; those placements inherit the general-answer ranking, which `MODEL_TIERS.md` says out loud rather than hiding.

**Tomorrow:** The workload input form, with state that survives a reload, and the report page rendering the engine output. The intake route then has everything it needs: a tested schema, a tested client and a tested prompt.

### Assumptions made today, no questions asked

1. **Cross-provider swaps are allowed.** The brief asks for "the cheapest models whose quality tier meets the requirement", so the engine recommends across providers rather than within one. The trade-off (migration work) belongs in the UI copy, not in the maths.
2. **The baseline assumes no caching today.** The user may already be caching; if they are, the baseline is overstated and the savings understated. Safe direction, and the form asks for the cacheable share explicitly.
3. **Cache hit rate is 90% for explicit caching, 100% for implicit.** Explicit caching pays a write premium on misses, so 90% is the honest steady-state number; implicit caching has no write step to miss.
4. **DeepSeek is priced at peak.** Off-peak is half price, so every DeepSeek saving is conservative.
5. **The 20% committed-capacity discount is taken as given by the brief**, not derived, and is stated on the results page next to the number.
6. **Hours in this log are session length.** They are mine, not a rounded-up estimate.
