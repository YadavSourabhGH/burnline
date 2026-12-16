# Prompts

The LLM does exactly one job in Burnline: turn a paragraph about a workload into the structured lines the cost engine needs. It never calculates a price, never picks a model to recommend, and never sees the savings figure. That split is the point of the exercise: the maths has to be reproducible by a person with a calculator, and the language model is the part that cannot be.

## The intake prompt (v1)

Sent to Groq, `temperature: 0`, JSON mode, one call per submission.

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

## What was tried and did not work

_This section gets its entries as the prompt is tested against real descriptions on Day 2 and 3. Nothing is listed here that was not actually run._
