import { MODELS, PROVIDER_LABELS, getModel } from "@/lib/pricing/catalog";
import type { CapabilityTier, Model, Workload, WorkloadLine } from "@/lib/pricing/types";
import { costPerRequest, effectiveInputPrice, monthlyCost } from "./cost";
import {
  QUALITY_LABELS,
  ROUTING_REASONS,
  ROUTING_SHARE,
  TASK_TYPE_LABELS,
  TIER_LABELS,
  WORKS_TIERS,
  eligibleTiers,
} from "./tiers";

/** Meterline sells committed capacity at a flat 20% off list. Stated, not derived. */
export const COMMITTED_CAPACITY_DISCOUNT = 0.2;

/**
 * The order levers are applied in, and why:
 *  1. downgrade  - the model swap changes every price below it, so it goes first.
 *  2. caching    - priced on the *recommended* model, never the old one.
 *  3. batch      - a discount on the post-caching cost of traffic that can wait.
 *  4. routing    - only the non-batched remainder, so a request cannot be both.
 *  5. committed  - 20% off whatever is left, applied last.
 * Each lever's saving is measured on the state the previous lever left behind,
 * so the five savings add up to exactly the headline saving.
 */
export const LEVER_ORDER = ["downgrade", "caching", "batch", "routing", "committed"] as const;

export type LeverKey = (typeof LEVER_ORDER)[number];

export const LEVER_LABELS: Record<LeverKey, string> = {
  downgrade: "Right-size the model",
  caching: "Prompt caching",
  batch: "Batch pricing",
  routing: "Route the easy requests",
  committed: "Committed capacity",
};

export interface LeverSaving {
  readonly key: LeverKey;
  readonly label: string;
  readonly monthlySavings: number;
  /** One line the UI shows next to the bar, explaining the arithmetic. */
  readonly detail: string;
}

export interface ModelOption {
  readonly modelId: string;
  readonly label: string;
  readonly provider: string;
  readonly tier: CapabilityTier;
  readonly tierLabel: string;
  readonly monthlyCost: number;
  readonly inputPerMTok: number;
  readonly outputPerMTok: number;
  readonly tradeoff: string;
}

const TIER_RANK: Record<CapabilityTier, number> = { S: 3, A: 2, B: 1, C: 0 };

export interface LineAnalysis {
  readonly line: WorkloadLine;
  readonly currentModelId: string;
  readonly currentModelLabel: string;
  readonly currentMonthlyCost: number;
  readonly recommendedModelId: string;
  readonly recommendedModelLabel: string;
  readonly recommendedMonthlyCost: number;
  readonly monthlySavings: number;
  readonly annualSavings: number;
  readonly savingsPct: number;
  readonly modelChanged: boolean;
  /** How many capability tiers the recommendation drops, 0 when it stays put. */
  readonly tierDrop: number;
  readonly reason: string;
  readonly levers: readonly LeverSaving[];
  readonly options: readonly ModelOption[];
  readonly warnings: readonly string[];
}

export type Verdict = "big_win" | "modest" | "already_efficient";

export interface ReportTotals {
  readonly currentMonthlyCost: number;
  readonly optimisedMonthlyCost: number;
  readonly monthlySavings: number;
  readonly annualSavings: number;
  readonly savingsPct: number;
}

export interface Report {
  readonly lines: readonly LineAnalysis[];
  readonly totals: ReportTotals;
  readonly leverTotals: readonly { key: LeverKey; label: string; monthlySavings: number }[];
  readonly verdict: Verdict;
  /** True when Meterline's committed-capacity offer should be surfaced. */
  readonly showCommittedOffer: boolean;
  readonly assumptions: {
    readonly leverOrder: readonly LeverKey[];
    readonly committedCapacityDiscount: number;
    readonly routingShares: Record<string, number>;
  };
}

function usd(value: number): string {
  return value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
}

function cheapestFor(line: WorkloadLine, tiers: readonly CapabilityTier[]): Model[] {
  const allowed = new Set(tiers);
  return MODELS.filter((model) => allowed.has(model.tier));
}

function sortByCost(models: readonly Model[], line: WorkloadLine): Model[] {
  return [...models].sort((a, b) => {
    const delta = monthlyCost(a, line, { applyCaching: true }) - monthlyCost(b, line, { applyCaching: true });
    if (Math.abs(delta) > 1e-9) return delta;
    return a.id.localeCompare(b.id);
  });
}

/** The smallest model that still works for this task, if it beats the recommended one. */
function routingModel(line: WorkloadLine, recommended: Model): Model | undefined {
  const candidates = sortByCost(cheapestFor(line, WORKS_TIERS[line.taskType]), line).filter(
    (model) => model.id !== recommended.id,
  );
  const recommendedPerRequest = costPerRequest(recommended, line, { applyCaching: true });
  const winner = candidates.find(
    (model) => costPerRequest(model, line, { applyCaching: true }) < recommendedPerRequest - 1e-12,
  );
  return winner;
}

function buildOptions(models: readonly Model[], line: WorkloadLine): ModelOption[] {
  return sortByCost(models, line)
    .slice(0, 3)
    .map((model) => {
      const cached = effectiveInputPrice(model, line.cacheablePrefixShare).cachingApplied;
      // "No caching" means three different things and the table should not
      // blame the model for the user's traffic shape.
      const cacheNote = cached
        ? "caching priced in"
        : model.pricing.cacheMode === "none"
          ? "no prompt caching on this provider"
          : "no repeated prefix to cache on this line";
      const tradeoffBits = [
        `${TIER_LABELS[model.tier]} tier for ${TASK_TYPE_LABELS[line.taskType]}`,
        `${usd(model.pricing.inputPerMTok)} in / ${usd(model.pricing.outputPerMTok)} out per M tokens`,
        cacheNote,
      ];
      if (model.pricing.batchDiscount > 0) tradeoffBits.push(`${Math.round(model.pricing.batchDiscount * 100)}% batch`);
      return {
        modelId: model.id,
        label: model.label,
        provider: PROVIDER_LABELS[model.provider],
        tier: model.tier,
        tierLabel: TIER_LABELS[model.tier],
        monthlyCost: monthlyCost(model, line, { applyCaching: true }),
        inputPerMTok: model.pricing.inputPerMTok,
        outputPerMTok: model.pricing.outputPerMTok,
        tradeoff: tradeoffBits.join(" · "),
      };
    });
}

export function analyseLine(line: WorkloadLine): LineAnalysis {
  const current = getModel(line.modelId);
  const allowed = eligibleTiers(line.qualityRequirement, line.taskType);
  const ranked = sortByCost(cheapestFor(line, allowed), line);

  const cheapestEligible = ranked[0];
  if (!cheapestEligible) {
    throw new Error(`No model clears the quality bar for ${line.taskType}/${line.qualityRequirement}`);
  }

  const currentCost = monthlyCost(current, line);
  // If nothing that clears the bar is cheaper than what they already run, say so
  // rather than recommending a model that costs more.
  const recommended =
    monthlyCost(cheapestEligible, line, { applyCaching: true }) < currentCost ? cheapestEligible : current;

  const recommendedCostBeforeCaching = monthlyCost(recommended, line);
  const recommendedCostCached = monthlyCost(recommended, line, { applyCaching: true });

  const downgradeSaving = Math.max(0, currentCost - recommendedCostBeforeCaching);
  const cachingSaving = Math.max(0, recommendedCostBeforeCaching - recommendedCostCached);
  const batchSaving = Math.max(
    0,
    line.batchShare * recommendedCostCached * recommended.pricing.batchDiscount,
  );

  const route = routingModel(line, recommended);
  const routeShare = route ? ROUTING_SHARE[line.taskType] : 0;
  const routeSaving =
    route === undefined
      ? 0
      : Math.max(
          0,
          (1 - line.batchShare) *
            routeShare *
            line.requestsPerMonth *
            (costPerRequest(recommended, line, { applyCaching: true }) -
              costPerRequest(route, line, { applyCaching: true })),
        );

  const beforeCommit =
    currentCost - downgradeSaving - cachingSaving - batchSaving - routeSaving;
  const committedSaving = Math.max(0, beforeCommit * COMMITTED_CAPACITY_DISCOUNT);
  const optimisedCost = beforeCommit - committedSaving;

  const levers: LeverSaving[] = [
    {
      key: "downgrade",
      label: LEVER_LABELS.downgrade,
      monthlySavings: downgradeSaving,
      detail:
        recommended.id === current.id
          ? `Nothing cheaper clears your "${QUALITY_LABELS[line.qualityRequirement]}" bar for ${TASK_TYPE_LABELS[line.taskType]}, so the model stays.`
          : `${current.label} to ${recommended.label}: ${usd(currentCost)} to ${usd(recommendedCostBeforeCaching)} a month at the same quality bar.`,
    },
    {
      key: "caching",
      label: LEVER_LABELS.caching,
      monthlySavings: cachingSaving,
      detail:
        cachingSaving > 0
          ? `${Math.round(line.cacheablePrefixShare * 100)}% of input is a repeated prefix, priced at ${recommended.label}'s cache-read rate instead of its input rate.`
          : `${recommended.label} has no cache price we can use, so this lever is zero.`,
    },
    {
      key: "batch",
      label: LEVER_LABELS.batch,
      monthlySavings: batchSaving,
      detail:
        batchSaving > 0
          ? `${Math.round(line.batchShare * 100)}% of requests can wait, at ${Math.round(recommended.pricing.batchDiscount * 100)}% off ${recommended.label}'s post-caching price.`
          : line.batchShare === 0
            ? "No traffic marked as able to wait, so there is nothing to batch."
            : `${recommended.label} has no batch tier.`,
    },
    {
      key: "routing",
      label: LEVER_LABELS.routing,
      monthlySavings: routeSaving,
      detail: (() => {
        if (route === undefined) {
          return `No smaller model beats ${recommended.label} on this task. ${ROUTING_REASONS[line.taskType]}`;
        }
        const routedShare = (1 - line.batchShare) * routeShare;
        if (routedShare < 0.005) {
          return `Nothing left to route: everything on this line is already batched, so the easy traffic is priced at the batch rate instead. ${ROUTING_REASONS[line.taskType]}`;
        }
        return `${Math.round(routedShare * 100)}% of the non-batched traffic moves to ${route.label}. ${ROUTING_REASONS[line.taskType]}`;
      })(),
    },
    {
      key: "committed",
      label: LEVER_LABELS.committed,
      monthlySavings: committedSaving,
      detail: `Meterline's committed-capacity rate: a flat ${Math.round(COMMITTED_CAPACITY_DISCOUNT * 100)}% off whatever is left after the other four levers.`,
    },
  ];

  const warnings: string[] = [];
  const tierDrop = Math.max(0, TIER_RANK[current.tier] - TIER_RANK[recommended.tier]);
  const priceRatio =
    recommendedCostBeforeCaching > 0 ? currentCost / recommendedCostBeforeCaching : 1;
  if (tierDrop === 0 && recommended.id !== current.id && priceRatio >= 5) {
    warnings.push(
      `Same tier on this table, but a ${Math.round(priceRatio)}x price gap usually means a capability gap the tiers cannot see. Put a sample of your own traffic through ${recommended.label} before switching the whole line.`,
    );
  }
  if (tierDrop >= 2) {
    warnings.push(
      `${recommended.label} is ${tierDrop} tiers below ${current.label}. If "${QUALITY_LABELS[line.qualityRequirement]}" was a loose answer, set the bar to "must stay frontier" and this swap disappears.`,
    );
  }
  if (recommended.pricing.cacheMode === "none" && line.cacheablePrefixShare > 0) {
    warnings.push(
      `${recommended.label} does not bill cached input, so the prefix lever is worth nothing on it.`,
    );
  }
  if (line.batchShare > 0 && recommended.pricing.batchDiscount === 0) {
    warnings.push(`${recommended.label} has no batch tier, so the wait-to-save lever is zero here.`);
  }
  if (current.notes) warnings.push(current.notes);
  if (recommended.notes && recommended.id !== current.id) warnings.push(recommended.notes);

  const monthlySavings = currentCost - optimisedCost;
  const reason =
    recommended.id === current.id
      ? `Already the cheapest model that clears your "${QUALITY_LABELS[line.qualityRequirement]}" bar for ${TASK_TYPE_LABELS[line.taskType]}; every dollar below comes from pricing levers, not a swap.`
      : `${recommended.label} clears the same "${QUALITY_LABELS[line.qualityRequirement]}" bar for ${TASK_TYPE_LABELS[line.taskType]} at ${usd(recommended.pricing.inputPerMTok)}/${usd(recommended.pricing.outputPerMTok)} per M tokens against ${usd(current.pricing.inputPerMTok)}/${usd(current.pricing.outputPerMTok)} for ${current.label}.`;

  return {
    line,
    currentModelId: current.id,
    currentModelLabel: current.label,
    currentMonthlyCost: currentCost,
    recommendedModelId: recommended.id,
    recommendedModelLabel: recommended.label,
    recommendedMonthlyCost: optimisedCost,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    savingsPct: currentCost === 0 ? 0 : monthlySavings / currentCost,
    modelChanged: recommended.id !== current.id,
    tierDrop,
    reason,
    levers,
    options: buildOptions(cheapestFor(line, allowed), line),
    warnings,
  };
}

function verdictFor(totals: ReportTotals): Verdict {
  if (totals.monthlySavings >= 1000) return "big_win";
  if (totals.monthlySavings >= 50) return "modest";
  return "already_efficient";
}

export function analyseWorkload(workload: Workload): Report {
  const lines = workload.lines.map(analyseLine);
  const currentMonthlyCost = lines.reduce((sum, line) => sum + line.currentMonthlyCost, 0);
  const optimisedMonthlyCost = lines.reduce((sum, line) => sum + line.recommendedMonthlyCost, 0);
  const monthlySavings = currentMonthlyCost - optimisedMonthlyCost;

  const totals: ReportTotals = {
    currentMonthlyCost,
    optimisedMonthlyCost,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    savingsPct: currentMonthlyCost === 0 ? 0 : monthlySavings / currentMonthlyCost,
  };

  const leverTotals = LEVER_ORDER.map((key) => ({
    key,
    label: LEVER_LABELS[key],
    monthlySavings: lines.reduce(
      (sum, line) => sum + (line.levers.find((lever) => lever.key === key)?.monthlySavings ?? 0),
      0,
    ),
  }));

  return {
    lines,
    totals,
    leverTotals,
    verdict: verdictFor(totals),
    showCommittedOffer: totals.monthlySavings >= 1000,
    assumptions: {
      leverOrder: LEVER_ORDER,
      committedCapacityDiscount: COMMITTED_CAPACITY_DISCOUNT,
      routingShares: ROUTING_SHARE,
    },
  };
}
