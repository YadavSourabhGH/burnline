import type { CacheMode, Model, WorkloadLine } from "@/lib/pricing/types";

/**
 * Share of cacheable input that actually hits the cache.
 * Explicit caching pays a write premium on misses, so it gets 0.9.
 * Implicit caching has no write step and no miss penalty, so misses just pay
 * the normal input rate and the effective rate already accounts for that.
 */
export const CACHE_HIT_RATE: Record<CacheMode, number> = {
  explicit: 0.9,
  implicit: 1,
  none: 0,
};

export function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export interface EffectiveInputPrice {
  /** Blended USD per million input tokens once the cacheable prefix is priced. */
  effectiveInputPerMTok: number;
  cachingApplied: boolean;
}

/**
 * Blends the published input price with the published cache-read price for the
 * share of input that is a repeated prefix. Providers with explicit caching
 * also charge a write price, which is paid on the misses.
 */
export function effectiveInputPrice(model: Model, cacheablePrefixShare: number): EffectiveInputPrice {
  const share = clamp01(cacheablePrefixShare);
  const cachedPrice = model.pricing.cachedInputPerMTok;

  if (share === 0 || cachedPrice === undefined || model.pricing.cacheMode === "none") {
    return { effectiveInputPerMTok: model.pricing.inputPerMTok, cachingApplied: false };
  }

  const hitRate = CACHE_HIT_RATE[model.pricing.cacheMode];
  const missPrice =
    model.pricing.cacheMode === "explicit"
      ? (model.pricing.cacheWritePerMTok ?? model.pricing.inputPerMTok)
      : model.pricing.inputPerMTok;

  const cachedTokenCost = hitRate * cachedPrice + (1 - hitRate) * missPrice;
  const effectiveInputPerMTok =
    (1 - share) * model.pricing.inputPerMTok + share * cachedTokenCost;

  return { effectiveInputPerMTok, cachingApplied: true };
}

export interface CostOptions {
  /** Price the cacheable prefix share. Default false: the baseline is what the bill says today. */
  readonly applyCaching?: boolean;
}

/** USD for a single request on this model. */
export function costPerRequest(model: Model, line: WorkloadLine, options: CostOptions = {}): number {
  const inputPrice = options.applyCaching
    ? effectiveInputPrice(model, line.cacheablePrefixShare).effectiveInputPerMTok
    : model.pricing.inputPerMTok;

  return (
    (line.avgInputTokens / 1_000_000) * inputPrice +
    (line.avgOutputTokens / 1_000_000) * model.pricing.outputPerMTok
  );
}

/** USD per month for this line on this model. */
export function monthlyCost(model: Model, line: WorkloadLine, options: CostOptions = {}): number {
  return line.requestsPerMonth * costPerRequest(model, line, options);
}
