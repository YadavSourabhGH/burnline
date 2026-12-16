import { MODELS } from "@/lib/pricing/catalog";

/**
 * The intake runs on OpenRouter, and only on models whose id ends in ":free".
 * That is not a preference: the key carries no credit, so a paid model would
 * fail at request time. The check is enforced in code so the app cannot
 * accidentally start spending money, which is what makes the spend cap a fact
 * rather than a promise.
 */
export const FREE_MODEL_SUFFIX = ":free";

/**
 * Pinned deliberately. Of the free models on this key, this is the only one
 * that returned schema-valid JSON in testing; the others were rate limited
 * upstream or truncated mid-object. See PROMPTS.md.
 */
export const DEFAULT_INTAKE_MODEL = "nvidia/nemotron-3-ultra-550b-a55b:free";

export function isFreeModel(modelId: string): boolean {
  return modelId.endsWith(FREE_MODEL_SUFFIX);
}

/** Hard ceiling on what a visitor can send to the provider, in characters. */
export const MAX_DESCRIPTION_CHARS = 1_200;

const MODEL_LINES = MODELS.map(
  (model) =>
    `${model.id} (${model.provider}, tier ${model.tier}, $${model.pricing.inputPerMTok}/M in, $${model.pricing.outputPerMTok}/M out)`,
).join("\n");

export const INTAKE_SYSTEM_PROMPT = `You convert a description of an LLM workload into JSON. You do not calculate costs.

Output one JSON object and nothing else. No prose, no markdown fences.

Shape:
{"lines":[{"label":string,"provider":string,"model":string,"requestsPerMonth":number,"avgInputTokens":number,"avgOutputTokens":number,"taskType":string,"qualityRequirement":string,"cacheablePrefixShare":number,"batchShare":number,"sources":{<fieldName>:"stated"|"inferred"}}],"notes":string}

Rules:
- "provider" must be one of: openai, anthropic, google, mistral, deepseek, groq, together
- "model" must be one of the model ids listed below. Never invent an id and never substitute a model from memory.
- "taskType" must be one of: chat, classification, summarisation, codegen, rag_qa, agentic
- "qualityRequirement" must be one of: frontier, good_enough, cheapest
- "cacheablePrefixShare" and "batchShare" are numbers from 0 to 1.
- If the user states a number, use it and mark that field "stated". If you have to estimate, estimate from the description, mark the field "inferred", and put the reason in "notes".
- One line per model the user runs. If they describe two workloads on two models, return two lines. Never merge them.
- If the description does not say which model, pick the cheapest model that plausibly fits and mark "model" inferred.
- requestsPerMonth is requests, not tokens. If the user gives tokens per month, divide by the token count per request and put the arithmetic in "notes".

Model ids:
${MODEL_LINES}`;

export interface IntakeMessages {
  readonly system: string;
  readonly user: string;
}

export function buildIntakeMessages(description: string): IntakeMessages {
  return {
    system: INTAKE_SYSTEM_PROMPT,
    user: description.slice(0, MAX_DESCRIPTION_CHARS),
  };
}
