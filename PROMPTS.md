# Prompts

The LLM does exactly one job in Burnline: turn a paragraph about a workload into the structured lines the cost engine needs. It never calculates a price, never picks a model to recommend, and never sees the savings figure. That split is the point of the exercise: the maths has to be reproducible by a person with a calculator, and the language model is the part that cannot be.

## The intake prompt (v1)

Sent to OpenRouter, pinned to `nvidia/nemotron-3-ultra-550b-a55b:free`, `temperature: 0`, JSON mode, one call per submission.

**System:**

```
You convert a description of an LLM workload into JSON. You do not calculate costs.

Output one JSON object and nothing else. No prose, no markdown fences.

Shape:
{"lines":[{"label":string,"provider":string,"model":string,"requestsPerMonth":number,
"avgInputTokens":number,"avgOutputTokens":number,"taskType":string,
"qualityRequirement":string,"cacheablePrefixShare":number,"batchShare":number,
"sources":{<fieldName>:"stated"|"inferred"}}],
"notes":string}

Rules:
- "provider" must be one of: openai, anthropic, google, mistral, deepseek, groq, together
- "model" must be one of the model ids listed below. Never invent an id and never
  substitute a model from memory.
- "taskType" must be one of: chat, classification, summarisation, codegen, rag_qa, agentic
- "qualityRequirement" must be one of: frontier, good_enough, cheapest
- "cacheablePrefixShare" and "batchShare" are numbers from 0 to 1.
- If the user states a number, use it and mark that field "stated". If you have to
  estimate, estimate from the description, mark the field "inferred", and put the
  reason in "notes".
- One line per model the user runs. If they describe two workloads on two models,
  return two lines. Never merge them.
- If the description does not say which model, use the model marked "default" for
  that provider and mark "model" inferred.
- requestsPerMonth is requests, not tokens. If the user gives tokens per month,
  divide by the token count per request and put the arithmetic in "notes".

Model ids:
<23 lines generated from src/lib/pricing/catalog.ts: id, provider, tier,
input and output price per million tokens>
```

**User:** the text the visitor typed, unchanged, capped at 1,200 characters before it reaches the provider.

**Response schema** (zod, `src/lib/intake/schema.ts`): `lines[]` with the eight workload fields plus a `sources` map, and an optional `notes` string. Anything outside the schema is stripped; anything that fails it sends the user to the manual form with the reason shown.

## Why it is written that way

- **The catalogue is in the prompt.** Twenty-three lines of `id, provider, tier, price` cost almost nothing and remove the most damaging failure: a model id that does not exist. Validation still checks it, because a prompt is not a guarantee.
- **`sources` is the model's own claim.** The UI needs to know which fields to mark as inferred, and asking the model is more reliable than guessing afterwards from the text. It is also the field most likely to be wrong, which is why it is displayed rather than acted on.
- **JSON only, no fences.** Fences are the most common reason a JSON parse fails in production, and telling the model not to use them is free. The parser still strips them defensively.
- **Temperature 0.** This is extraction, not writing. Variance is a bug.
- **One call.** No tool use, no agent loop, no retry loop. A retry on invalid output would double the worst-case cost of an already-failing request, and the manual form is a better answer than a second guess.
- **"You do not calculate costs" is stated explicitly.** The model has seen a million posts about token pricing and will happily volunteer a savings estimate. The engine ignores anything outside the schema, but saying it plainly reduces the padding in the output.

## The free tier, and what it means for this prompt

The key carries no credit, so only model ids ending in `:free` work, and the account gets **50 free requests a day**. That has three consequences the prompt and the client are built around:

- **The model is pinned, not chosen at runtime.** A free model can be rate limited upstream at any moment, so the app does not shop around between models at request time: it uses the one that is known to work and falls back to the manual form when it does not.
- **The token ceiling is generous but real.** Free models on this provider often spend part of the budget on reasoning tokens before writing any JSON. 900 tokens truncated the output mid-object; 2,000 fits.
- **Latency is 15 to 25 seconds.** The intake screen has to say what it is doing. A spinner would look broken.

## What was tried and did not work

All four results below are from one live run on 2026-12-16 against the real key, same input, same prompt. The input was this paragraph:

> We run a support chatbot on Claude Sonnet 5.5, about 400k messages a month. Each prompt is roughly 1800 tokens because we paste our policy doc at the top, and the answers are about 250 tokens. Quality is fine as it is. Maybe a third of the traffic is overnight tickets that nobody reads until morning.

| Model | Result |
| --- | --- |
| `z-ai/glm-5.3:free` | 429, rate limited upstream. |
| `meta/muse-ember-1.1:free` | Truncated mid-JSON at the original 900 token ceiling, and again at 2,000: it spends the budget reasoning before it writes. |
| `google/gemma-4-31b-it:free` | 429, rate limited upstream. |
| `nvidia/nemotron-3-ultra-550b-a55b:free` | **Valid, schema-passing JSON in 19.8 seconds.** |

The output that passed is worth reading closely, because it is the argument for schema validation rather than trust:

```json
{"lines":[{"label":"support-chatbot","provider":"anthropic",
"model":"anthropic/claude-sonnet-5.5","requestsPerMonth":400000,
"avgInputTokens":1800,"avgOutputTokens":250,"taskType":"chat",
"qualityRequirement":"good_enough","cacheablePrefixShare":0.8,"batchShare":0.33,
"sources":{"provider":"stated","model":"stated","requestsPerMonth":"stated",
"avgInputTokens":"stated","avgOutputTokens":"stated","taskType":"inferred",
"qualityRequirement":"inferred","cacheablePrefixShare":"inferred","batchShare":"inferred"}},
"notes":"Cacheable prefix share estimated at 0.8 because policy doc likely constitutes mos..."}
```

It read the model, the volume and the token counts correctly, turned "a third of the traffic is overnight" into `batchShare: 0.33`, marked every guess as a guess, and explained its own estimate in `notes`. It also invented `cacheablePrefixShare: 0.8` from "we paste our policy doc at the top", which is plausible and unverifiable, and is exactly why that field is marked inferred and shown to the user as an editable input before anything is priced.

**Two bugs this run found, both now fixed:**

1. **A 429 was reported as our own budget running out.** The first client mapped any 429 to `budget_exhausted`, which would have told a visitor to come back tomorrow for a limit that clears in a minute. Provider throttling and our daily counter are now separate failures with separate copy.
2. **Truncated JSON was reported as malformed JSON.** The first client parsed whatever came back and called it invalid when the parse failed. It now checks `finish_reason` first, so a model that ran out of room mid-object reports `truncated` rather than sending the user to a form with a misleading reason.

Neither bug was visible without a real provider. Both would have been visible to anyone reading the failure copy in the UI.
