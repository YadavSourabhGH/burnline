import type { Model, ProviderId } from "./types";

/**
 * Every number in this file was read off the provider's own pricing page on
 * `checkedOn` and is listed with its source in PRICING_SOURCES.md.
 *
 * Two deliberate conventions:
 *  - Standard, short-context tier only. Long-context surcharges, priority/fast
 *    tiers and regional premiums are ignored, so savings are never overstated.
 *  - DeepSeek is recorded at its PEAK rate. Off-peak is half price, so a real
 *    DeepSeek bill is at or below what this engine says.
 */

const CHECKED_ON = "2026-12-16";

export const PROVIDER_LABELS: Record<ProviderId, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google Gemini",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq (open-weight)",
  together: "Together (open-weight)",
};

export const MODELS: readonly Model[] = [
  // ---------------------------------------------------------------- OpenAI
  {
    id: "openai/gpt-6.3-astra",
    provider: "openai",
    label: "GPT-6.3 Astra",
    apiModel: "gpt-6.3-astra",
    tier: "S",
    contextWindow: 272_000,
    pricing: {
      inputPerMTok: 8,
      outputPerMTok: 40,
      cachedInputPerMTok: 0.4,
      cacheWritePerMTok: 10,
      cacheMode: "explicit",
      batchDiscount: 0.5,
    },
    sourceUrl: "https://platform.openai.com/docs/pricing",
    checkedOn: CHECKED_ON,
    notes: "Long-context rates apply above 272K input tokens and are not modelled.",
  },
  {
    id: "openai/gpt-6.2-sol",
    provider: "openai",
    label: "GPT-6.2 Sol",
    apiModel: "gpt-6.2-sol",
    tier: "A",
    contextWindow: 272_000,
    pricing: {
      inputPerMTok: 2,
      outputPerMTok: 10,
      cachedInputPerMTok: 0.1,
      cacheWritePerMTok: 2.5,
      cacheMode: "explicit",
      batchDiscount: 0.5,
    },
    sourceUrl: "https://platform.openai.com/docs/pricing",
    checkedOn: CHECKED_ON,
  },
  {
    id: "openai/gpt-6.1-terra",
    provider: "openai",
    label: "GPT-6.1 Terra",
    apiModel: "gpt-6.1-terra",
    tier: "B",
    contextWindow: 272_000,
    pricing: {
      inputPerMTok: 1,
      outputPerMTok: 5,
      cachedInputPerMTok: 0.05,
      cacheWritePerMTok: 1.25,
      cacheMode: "explicit",
      batchDiscount: 0.5,
    },
    sourceUrl: "https://platform.openai.com/docs/pricing",
    checkedOn: CHECKED_ON,
  },
  {
    id: "openai/gpt-6-luna",
    provider: "openai",
    label: "GPT-6 Luna",
    apiModel: "gpt-6-luna",
    tier: "C",
    contextWindow: 272_000,
    pricing: {
      inputPerMTok: 0.1,
      outputPerMTok: 0.5,
      cachedInputPerMTok: 0.01,
      cacheWritePerMTok: 0.125,
      cacheMode: "explicit",
      batchDiscount: 0.5,
    },
    sourceUrl: "https://platform.openai.com/docs/pricing",
    checkedOn: CHECKED_ON,
  },

  // ------------------------------------------------------------- Anthropic
  {
    id: "anthropic/claude-fable-5.2",
    provider: "anthropic",
    label: "Claude Fable 5.2",
    apiModel: "claude-fable-5.2",
    tier: "S",
    contextWindow: 200_000,
    pricing: {
      inputPerMTok: 8,
      outputPerMTok: 40,
      cachedInputPerMTok: 0.2,
      cacheWritePerMTok: 10,
      cacheMode: "explicit",
      batchDiscount: 0.5,
    },
    sourceUrl: "https://www.anthropic.com/pricing",
    checkedOn: CHECKED_ON,
  },
  {
    id: "anthropic/claude-opus-5.5",
    provider: "anthropic",
    label: "Claude Opus 5.5",
    apiModel: "claude-opus-5.5",
    tier: "A",
    contextWindow: 200_000,
    pricing: {
      inputPerMTok: 4,
      outputPerMTok: 20,
      cachedInputPerMTok: 0.2,
      cacheWritePerMTok: 5,
      cacheMode: "explicit",
      batchDiscount: 0.5,
    },
    sourceUrl: "https://www.anthropic.com/pricing",
    checkedOn: CHECKED_ON,
  },
  {
    id: "anthropic/claude-sonnet-5.5",
    provider: "anthropic",
    label: "Claude Sonnet 5.5",
    apiModel: "claude-sonnet-5.5",
    tier: "B",
    contextWindow: 200_000,
    pricing: {
      inputPerMTok: 2,
      outputPerMTok: 10,
      cachedInputPerMTok: 0.1,
      cacheWritePerMTok: 2.5,
      cacheMode: "explicit",
      batchDiscount: 0.5,
    },
    sourceUrl: "https://www.anthropic.com/pricing",
    checkedOn: CHECKED_ON,
  },
  {
    id: "anthropic/claude-haiku-5.5",
    provider: "anthropic",
    label: "Claude Haiku 5.5",
    apiModel: "claude-haiku-5.5",
    tier: "C",
    contextWindow: 200_000,
    pricing: {
      inputPerMTok: 0.1,
      outputPerMTok: 0.5,
      cachedInputPerMTok: 0.01,
      cacheWritePerMTok: 0.125,
      cacheMode: "explicit",
      batchDiscount: 0.5,
    },
    sourceUrl: "https://www.anthropic.com/pricing",
    checkedOn: CHECKED_ON,
    notes: "Rates shown are for prompts up to 100K tokens; above that input and output are 5x.",
  },

  // ---------------------------------------------------------------- Google
  {
    id: "google/gemini-4-carbon",
    provider: "google",
    label: "Gemini 4 Carbon",
    apiModel: "gemini-4-carbon",
    tier: "S",
    contextWindow: 1_000_000,
    pricing: {
      inputPerMTok: 4,
      outputPerMTok: 20,
      cachedInputPerMTok: 0.2,
      cacheMode: "implicit",
      batchDiscount: 0.5,
    },
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedOn: CHECKED_ON,
    notes: "Implicit caching only: no cache-write charge, and from 2027-01-12 writes cost 1.25x input.",
  },
  {
    id: "google/gemini-4-neon",
    provider: "google",
    label: "Gemini 4 Neon",
    apiModel: "gemini-4-neon",
    tier: "A",
    contextWindow: 1_000_000,
    pricing: {
      inputPerMTok: 3,
      outputPerMTok: 15,
      cachedInputPerMTok: 0.15,
      cacheMode: "implicit",
      batchDiscount: 0.5,
    },
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedOn: CHECKED_ON,
  },
  {
    id: "google/gemini-4-hydrogen",
    provider: "google",
    label: "Gemini 4 Hydrogen",
    apiModel: "gemini-4-hydrogen",
    tier: "B",
    contextWindow: 1_000_000,
    pricing: {
      inputPerMTok: 1.5,
      outputPerMTok: 7.5,
      cachedInputPerMTok: 0.075,
      cacheMode: "implicit",
      batchDiscount: 0.5,
    },
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedOn: CHECKED_ON,
  },
  {
    id: "google/gemini-3.8-flash",
    provider: "google",
    label: "Gemini 3.8 Flash",
    apiModel: "gemini-3.8-flash",
    tier: "B",
    contextWindow: 1_000_000,
    pricing: {
      inputPerMTok: 0.75,
      outputPerMTok: 3.75,
      cachedInputPerMTok: 0.075,
      cacheMode: "implicit",
      batchDiscount: 0.5,
    },
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedOn: CHECKED_ON,
    notes: "Promotional rate through 2026-12-31; list price doubles to $1.50/$7.50 on 2027-01-01.",
  },
  {
    id: "google/gemini-3.5-flash-lite",
    provider: "google",
    label: "Gemini 3.5 Flash-Lite",
    apiModel: "gemini-3.5-flash-lite",
    tier: "C",
    contextWindow: 1_000_000,
    pricing: {
      inputPerMTok: 0.3,
      outputPerMTok: 2.5,
      cachedInputPerMTok: 0.03,
      cacheMode: "implicit",
      batchDiscount: 0.5,
    },
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedOn: CHECKED_ON,
  },

  // --------------------------------------------------------------- Mistral
  {
    id: "mistral/mistral-large-4",
    provider: "mistral",
    label: "Mistral Large 4",
    apiModel: "mistral-large-4-0",
    tier: "A",
    contextWindow: 256_000,
    pricing: {
      inputPerMTok: 0.7,
      outputPerMTok: 2.1,
      cachedInputPerMTok: 0.07,
      cacheMode: "explicit",
      batchDiscount: 0.5,
    },
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    checkedOn: CHECKED_ON,
  },
  {
    id: "mistral/mistral-small-4",
    provider: "mistral",
    label: "Mistral Small 4",
    apiModel: "mistral-small-4",
    tier: "B",
    contextWindow: 256_000,
    pricing: {
      inputPerMTok: 0.15,
      outputPerMTok: 0.6,
      cacheMode: "none",
      batchDiscount: 0.5,
    },
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    checkedOn: CHECKED_ON,
  },
  {
    id: "mistral/ministral-3-8b",
    provider: "mistral",
    label: "Ministral 3 (8B)",
    apiModel: "ministral-3-8b",
    tier: "C",
    contextWindow: 256_000,
    pricing: {
      inputPerMTok: 0.15,
      outputPerMTok: 0.15,
      cacheMode: "none",
      batchDiscount: 0.5,
    },
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    checkedOn: CHECKED_ON,
  },

  // -------------------------------------------------------------- DeepSeek
  {
    id: "deepseek/deepseek-v4-pro",
    provider: "deepseek",
    label: "DeepSeek V4 Pro",
    apiModel: "deepseek-v4-pro",
    tier: "A",
    contextWindow: 1_000_000,
    pricing: {
      inputPerMTok: 1.32,
      outputPerMTok: 3.96,
      cachedInputPerMTok: 0.044,
      cacheMode: "explicit",
      batchDiscount: 0,
    },
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    checkedOn: CHECKED_ON,
    notes: "Peak rate. Off-peak (all hours outside 01:00-04:00 and 06:00-10:00 UTC on weekdays) is half.",
  },
  {
    id: "deepseek/deepseek-flash",
    provider: "deepseek",
    label: "DeepSeek V4.1 Flash",
    apiModel: "deepseek-flash",
    tier: "B",
    contextWindow: 1_000_000,
    pricing: {
      inputPerMTok: 0.3,
      outputPerMTok: 1.2,
      cachedInputPerMTok: 0.006,
      cacheMode: "explicit",
      batchDiscount: 0,
    },
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    checkedOn: CHECKED_ON,
    notes: "Peak rate; off-peak is half. No batch API, so the batch lever is zero here.",
  },

  // ------------------------------------------------------------------ Groq
  {
    id: "groq/gpt-oss-120b",
    provider: "groq",
    label: "GPT-OSS 120B on Groq",
    apiModel: "openai/gpt-oss-120b",
    tier: "B",
    contextWindow: 131_072,
    pricing: {
      inputPerMTok: 0.33,
      outputPerMTok: 0.71,
      cacheMode: "none",
      batchDiscount: 0,
    },
    sourceUrl: "https://console.groq.com/docs/models",
    checkedOn: CHECKED_ON,
    notes: "Open-weight (Apache 2.0) served on Groq. No batch API, no prompt caching.",
  },
  {
    id: "groq/gpt-oss-20b",
    provider: "groq",
    label: "GPT-OSS 20B on Groq",
    apiModel: "openai/gpt-oss-20b",
    tier: "C",
    contextWindow: 131_072,
    pricing: {
      inputPerMTok: 0.17,
      outputPerMTok: 0.36,
      cacheMode: "none",
      batchDiscount: 0,
    },
    sourceUrl: "https://console.groq.com/docs/models",
    checkedOn: CHECKED_ON,
  },

  // -------------------------------------------------------------- Together
  {
    id: "together/muse-spark-open-816b",
    provider: "together",
    label: "Muse Spark Open 816B",
    apiModel: "meta-models/Muse-Spark-Open-816B-A42B",
    tier: "A",
    contextWindow: 131_072,
    pricing: {
      inputPerMTok: 1.25,
      outputPerMTok: 4.25,
      cachedInputPerMTok: 0.15,
      cacheMode: "explicit",
      batchDiscount: 0,
    },
    sourceUrl: "https://www.together.ai/pricing",
    checkedOn: CHECKED_ON,
  },
  {
    id: "together/qwen3.8-flash",
    provider: "together",
    label: "Qwen3.8 Flash",
    apiModel: "Qwen/Qwen3.8-Flash",
    tier: "C",
    contextWindow: 262_144,
    pricing: {
      inputPerMTok: 0.15,
      outputPerMTok: 0.47,
      cacheMode: "none",
      batchDiscount: 0,
    },
    sourceUrl: "https://www.together.ai/pricing",
    checkedOn: CHECKED_ON,
  },
  {
    id: "together/deepseek-v4.1-flash",
    provider: "together",
    label: "DeepSeek V4.1 Flash on Together",
    apiModel: "deepseek-ai/DeepSeek-V4.1-Flash",
    tier: "B",
    contextWindow: 262_144,
    pricing: {
      inputPerMTok: 0.3,
      outputPerMTok: 1.2,
      cachedInputPerMTok: 0.006,
      cacheMode: "explicit",
      batchDiscount: 0,
    },
    sourceUrl: "https://www.together.ai/pricing",
    checkedOn: CHECKED_ON,
  },
] as const;

const BY_ID = new Map(MODELS.map((model) => [model.id, model]));

export function getModel(id: string): Model {
  const model = BY_ID.get(id);
  if (!model) throw new Error(`Unknown model id: ${id}`);
  return model;
}

export function findModel(id: string): Model | undefined {
  return BY_ID.get(id);
}

export function modelsByProvider(): Map<ProviderId, Model[]> {
  const grouped = new Map<ProviderId, Model[]>();
  for (const model of MODELS) {
    const list = grouped.get(model.provider) ?? [];
    list.push(model);
    grouped.set(model.provider, list);
  }
  return grouped;
}
