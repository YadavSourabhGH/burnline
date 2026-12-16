import type { LineAnalysis, Report } from "@/lib/engine/optimise";
import { money, money2, percent } from "@/lib/format";

const panel = "rounded-xl border border-[var(--rule)] bg-white";

function Headline({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="border-t-2 border-neutral-900 pt-3">
      <p className="text-xs font-medium uppercase tracking-[0.14em] text-neutral-600">{label}</p>
      <p
        className={`tabular mt-1 text-3xl font-semibold tracking-tight sm:text-4xl ${
          accent ? "text-[#c2410c]" : "text-neutral-900"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function LeverChart({ report }: { report: Report }) {
  const max = Math.max(...report.leverTotals.map((lever) => lever.monthlySavings), 1);
  return (
    <section aria-labelledby="levers-heading" className={`${panel} p-6`}>
      <h2 id="levers-heading" className="display text-2xl text-neutral-900">
        Where the savings come from
      </h2>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-neutral-600">
        Five levers, applied in this order. Each one is priced on what the one before it left behind, so the bars add
        up to the headline figure instead of double counting.
      </p>
      <ul className="mt-5 flex flex-col gap-3">
        {report.leverTotals.map((lever, index) => {
          const width = Math.round((lever.monthlySavings / max) * 100);
          return (
            <li key={lever.key} className="grid grid-cols-[1.5rem_1fr] items-start gap-3">
              <span
                aria-hidden="true"
                className="tabular mt-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-neutral-900 text-xs font-semibold text-white"
              >
                {index + 1}
              </span>
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium text-neutral-900">{lever.label}</span>
                  <span className="tabular text-sm font-semibold text-neutral-900">
                    {money(lever.monthlySavings)}/mo
                  </span>
                </div>
                {lever.monthlySavings > 0 ? (
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-neutral-200">
                    <div
                      className="h-full rounded-full bg-[#ea580c]"
                      style={{ width: `${Math.max(width, 2)}%` }}
                      role="img"
                      aria-label={`${lever.label}: ${money(lever.monthlySavings)} a month`}
                    />
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-neutral-600">No saving on this workload</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function LineCard({ analysis }: { analysis: LineAnalysis }) {
  const { line } = analysis;
  return (
    <section className={`${panel} p-6`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="display text-2xl text-neutral-900">{line.label ?? "Workload"}</h3>
        <p className="tabular text-sm text-neutral-600">
          {line.requestsPerMonth.toLocaleString("en-US")} requests a month, {line.avgInputTokens} in /{" "}
          {line.avgOutputTokens} out
        </p>
      </div>

      <div className="mt-4 grid gap-4 border-t border-neutral-200 pt-4 sm:grid-cols-[1fr_auto_1fr] sm:items-start">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-neutral-600">You are on</p>
          <p className="mt-1 text-base font-semibold text-neutral-900">{analysis.currentModelLabel}</p>
          <p className="tabular text-2xl font-semibold text-neutral-900">{money(analysis.currentMonthlyCost)}/mo</p>
        </div>
        <p aria-hidden="true" className="hidden self-center text-lg text-neutral-500 sm:block">
          →
        </p>
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-neutral-600">We would move it to</p>
          <p className="mt-1 text-base font-semibold text-neutral-900">{analysis.recommendedModelLabel}</p>
          <p className="tabular text-2xl font-semibold text-[#c2410c]">{money(analysis.recommendedMonthlyCost)}/mo</p>
        </div>
      </div>

      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-700">{analysis.reason}</p>

      <ul className="mt-4 flex flex-col">
        {analysis.levers.map((lever) => (
          <li
            key={lever.key}
            className="flex items-start justify-between gap-4 border-t border-neutral-200 py-2 text-sm"
          >
            <span className="text-neutral-700">
              <span className="font-medium text-neutral-900">{lever.label}.</span> {lever.detail}
            </span>
            <span className="tabular shrink-0 font-semibold text-neutral-900">{money2(lever.monthlySavings)}</span>
          </li>
        ))}
      </ul>

      <div
        className="mt-5 overflow-x-auto"
        role="region"
        aria-label={`Top three options for ${line.label ?? "this line"}`}
        tabIndex={0}
      >
        <table className="w-full min-w-[560px] text-left text-sm">
          <caption className="sr-only">
            Top three options for {line.label ?? "this line"}, by monthly cost
          </caption>
          <thead>
            <tr className="text-xs uppercase tracking-[0.12em] text-neutral-600">
              <th scope="col" className="py-2 pr-3 font-medium">
                Option
              </th>
              <th scope="col" className="py-2 pr-3 font-medium">
                Tier
              </th>
              <th scope="col" className="py-2 pr-3 font-medium">
                Monthly
              </th>
              <th scope="col" className="py-2 font-medium">
                Trade-off
              </th>
            </tr>
          </thead>
          <tbody>
            {analysis.options.map((option) => (
              <tr key={option.modelId} className="border-t border-neutral-200">
                <th scope="row" className="py-2 pr-3 font-medium text-neutral-900">
                  {option.label}
                </th>
                <td className="py-2 pr-3 text-neutral-700">{option.tierLabel}</td>
                <td className="tabular py-2 pr-3 font-semibold text-neutral-900">{money(option.monthlyCost)}</td>
                <td className="py-2 text-neutral-600">{option.tradeoff}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {analysis.warnings.length > 0 ? (
        <ul className="mt-4 flex flex-col gap-1 border-t border-neutral-200 pt-3">
          {analysis.warnings.map((warning) => (
            <li key={warning} className="text-xs leading-relaxed text-neutral-600">
              {warning}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export function ReportView({ report }: { report: Report }) {
  const { totals } = report;
  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-6 sm:grid-cols-3">
        <Headline label="You spend now" value={`${money(totals.currentMonthlyCost)}/mo`} />
        <Headline label="Optimised" value={`${money(totals.optimisedMonthlyCost)}/mo`} />
        <Headline label="Annual saving" value={money(totals.annualSavings)} accent />
      </div>

      {report.verdict === "big_win" ? (
        <section className="rounded-xl border-l-4 border-[#ea580c] bg-neutral-900 p-6 text-white">
          <h2 className="display text-2xl">
            {money(totals.monthlySavings)} a month is worth a conversation
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-300">
            At this size, committed capacity is where most of the rest of the saving sits: Meterline sells LLM capacity
            in advance at a flat 20% off list, and the routing and caching above compound with it. If the number is
            close to right, the next step is 20 minutes where we check it against your real bill.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href="#talk"
              className="min-h-11 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-neutral-900 hover:bg-neutral-200"
            >
              Book a call about this report
            </a>
            <a
              href="#save"
              className="min-h-11 rounded-lg border border-neutral-600 px-5 py-3 text-sm font-semibold text-white hover:border-white"
            >
              Email me the report first
            </a>
          </div>
        </section>
      ) : null}

      {report.verdict === "modest" ? (
        <section className={`${panel} p-6`}>
          <h2 className="display text-2xl text-neutral-900">
            {money(totals.monthlySavings)} a month, {percent(totals.savingsPct)} of the bill
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-700">
            Worth doing, not worth a procurement project. The model swap is usually most of it, and it is reversible
            in an afternoon.
          </p>
        </section>
      ) : null}

      {report.verdict === "already_efficient" ? (
        <section className={`${panel} p-6`}>
          <h2 className="display text-2xl text-neutral-900">Nothing here is worth changing</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-700">
            The levers add up to {money(totals.monthlySavings)} a month
            {totals.savingsPct >= 0.1
              ? `, which is ${percent(totals.savingsPct)} of the bill: proportionally large, absolutely not worth an afternoon of your time`
              : ", which is inside the noise of a bill this size"}
            . We would rather say that than invent a saving. What would change it is a price drop, or a new model in
            the tier you need.
          </p>
          <a
            href="#notify"
            className="mt-5 inline-block min-h-11 rounded-lg bg-neutral-900 px-5 py-3 text-sm font-semibold text-white hover:bg-neutral-700"
          >
            Tell me when prices drop for my stack
          </a>
        </section>
      ) : null}

      <LeverChart report={report} />

      {report.lines.map((analysis) => (
        <LineCard key={analysis.line.id} analysis={analysis} />
      ))}

      <section aria-labelledby="assumptions-heading" className="border-t border-[var(--rule)] pt-6">
        <h2 id="assumptions-heading" className="text-base font-semibold text-neutral-900">
          What this assumes
        </h2>
        <ul className="mt-2 flex max-w-3xl list-disc flex-col gap-1 pl-5 text-sm leading-relaxed text-neutral-600">
          <li>
            Prices are the providers&apos; published standard rates, read on 2026-12-16, listed in PRICING_SOURCES.md.
          </li>
          <li>The baseline assumes you are not caching today, so a team that already does will see smaller savings.</li>
          <li>Cache hit rate is 90% where the provider charges for cache writes, 100% where caching is implicit.</li>
          <li>
            Committed capacity is a flat {percent(report.assumptions.committedCapacityDiscount)} off what the other
            four levers leave.
          </li>
          <li>Routing splits are assumptions per task type, shown next to each routing saving.</li>
        </ul>
      </section>
    </div>
  );
}
