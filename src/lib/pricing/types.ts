/** Shared vocabulary for the price catalogue and the cost engine. */

export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq"
  | "together";

export type TaskType =
  | "chat"
  | "classification"
  | "summarisation"
  | "codegen"
  | "rag_qa"
  | "agentic";

export type QualityRequirement = "frontier" | "good_enough" | "cheapest";

/**
 * Capability tiers, applied per task type in `tiers.ts`:
 * S = frontier, A = strong, B = mid, C = small.
 */
export type CapabilityTier = "S" | "A" | "B" | "C";

/** How a provider charges for a repeated prompt prefix. */
export type CacheMode = "explicit" | "implicit" | "none";

export interface ModelPricing {
  /** USD per million input tokens, standard tier, short context. */
  readonly inputPerMTok: number;
  /** USD per million output tokens, standard tier. */
  readonly outputPerMTok: number;
  /** USD per million cached input tokens (cache read). */
  readonly cachedInputPerMTok?: number;
  /** USD per million tokens to write a cache entry, where the provider charges a premium. */
  readonly cacheWritePerMTok?: number;
  readonly cacheMode: CacheMode;
  /** Fraction taken off list price for batch/async traffic, e.g. 0.5. */
  readonly batchDiscount: number;
}

export interface Model {
  /** Stable id used in the app and stored in saved reports, e.g. "openai/gpt-6.2-sol". */
  readonly id: string;
  readonly provider: ProviderId;
  readonly label: string;
  /** The provider's own model string, for copy-paste into their SDK. */
  readonly apiModel: string;
  readonly tier: CapabilityTier;
  readonly contextWindow: number;
  readonly pricing: ModelPricing;
  readonly sourceUrl: string;
  /** ISO date the price was read off the provider's page. */
  readonly checkedOn: string;
  readonly notes?: string;
}

export interface WorkloadLine {
  readonly id: string;
  readonly label?: string;
  readonly provider: ProviderId;
  readonly modelId: string;
  readonly requestsPerMonth: number;
  readonly avgInputTokens: number;
  readonly avgOutputTokens: number;
  readonly taskType: TaskType;
  readonly qualityRequirement: QualityRequirement;
  /** Share of input tokens that repeat as a stable prefix, 0 to 1. */
  readonly cacheablePrefixShare: number;
  /** Share of requests that can wait up to 24h, 0 to 1. */
  readonly batchShare: number;
}

export interface Workload {
  readonly lines: readonly WorkloadLine[];
}
