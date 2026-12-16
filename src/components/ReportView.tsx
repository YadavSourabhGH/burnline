import type { LineAnalysis, Report } from "@/lib/engine/optimise";
import { money, money2, percent } from "@/lib/format";

function Stat({ label, value, tone = "ink" }: { label: string; value: string; tone?: "ink" | "accent" }) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">{label}</p>
      <p
        className={
          tone === "accent"
            ? "mt-2 text-4xl font-semibold tracking-tight text-[#c2410c]"
            : "mt-2 text-4xl font-semibold tracking-tight text-neutral-900"
        }
      >
        {value}
      </p>
    </div>
  );
}

function LeverChart({ report }: { report: Report }) {
  const max = Math.max(...report.leverTotals.map((lever) => lever.monthlySavings), 1);
  return (
    <section aria-labelledby="levers-heading" className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
      <h2 id="levers-heading" className="text-lg font-semibold text-neutral-900">
        Where the savings come from
      </h2>
      <p className="mt-1 text-sm text-neutral-600">
        Five levers, applied in this order. Each one is priced on what the one before it left behind, so the bars add
        up to the headline figure instead of double counting.
      </p>
      <ul className="mt-5 flex flex-col gap-3">
        {report.leverTotals.map((lever, index) => {
          const width = Math.round((lever.monthlySavings / max) * 100);
          return (
            <li key={lever.key} className="grid grid-cols-[auto_1fr] items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-neutral-100 text-xs font-semibold text-neutral-600"
              >
                {index + 1}
              </span>
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium text-neutral-800">{lever.label}</span>
                  <span className="text-sm font-semibold text-neutral-900">{money(lever.monthlySavings)}/mo</span>
                </div>
                {lever.monthlySavings > 0 ? (
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-neutral-100">
                    <div
                      className="h-full rounded-full bg-[#ea580c]"
                      style={{ width: `${Math.max(width, 2)}%` }}
                      role="img"
                      aria-label={`${lever.label}: ${money(lever.monthlySavings)} a month`}
                    />
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-neutral-400">No saving on this workload</p>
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
    <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-semibold text-neutral-900">{line.label ?? "Workload"}</h3>
        <p className="text-sm text-neutral-500">
          {line.requestsPerMonth.toLocaleString("en-US")} requests a month, {line.avgInputTokens} in /{" "}
          {line.avgOutputTokens} out
        </p>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">You are on</p>
          <p className="text-base font-semibold text-neutral-900">{analysis.currentModelLabel}</p>
          <p className="text-2xl font-semibold text-neutral-900">{money(analysis.currentMonthlyCost)}/mo</p>
        </div>
        <div aria-hidden="true" className="hidden text-2xl text-neutral-400 sm:block">
          to
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">We would move it to</p>
          <p className="text-base font-semibold text-neutral-900">{analysis.recommendedModelLabel}</p>
          <p className="text-2xl font-semibold text-[#c2410c]">{money(analysis.recommendedMonthlyCost)}/mo</p>
        </div>
      </div>

      <p className="mt-3 text-sm text-neutral-700">{analysis.reason}</p>

      <ul className="mt-4 flex flex-col gap-2">
        {analysis.levers.map((lever) => (
          <li key={lever.key} className="flex items-start justify-between gap-4 border-t border-neutral-100 pt-2 text-sm">
            <span className="text-neutral-700">
              <span className="font-medium text-neutral-900">{lever.label}.</span> {lever.detail}
            </span>
            <span className="shrink-0 font-semibold text-neutral-900">{money2(lever.monthlySavings)}</span>
          </li>
        ))}
      </ul>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <caption className="sr-only">
            Top three options for {line.label ?? "this line"}, by monthly cost
          </caption>
          <thead>
            <tr className="text-xs uppercase tracking-wide text-neutral-500">
              <th scope="col" className="py-2 pr-3 font-medium">Option</th>
              <th scope="col" className="py-2 pr-3 font-medium">Tier</th>
              <th scope="col" className="py-2 pr-3 font-medium">Monthly</th>
              <th scope="col" className="py-2 font-medium">Trade-off</th>
            </tr>
          </thead>
          <tbody>
            {analysis.options.map((option) => (
              <tr key={option.modelId} className="border-t border-neutral-100">
                <th scope="row" className="py-2 pr-3 font-medium text-neutral-900">
                  {option.label}
                </th>
                <td className="py-2 pr-3 text-neutral-700">{option.tierLabel}</td>
                <td className="py-2 pr-3 font-semibold text-neutral-900">{money(option.monthlyCost)}</td>
                <td className="py-2 text-neutral-600">{option.tradeoff}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {analysis.warnings.length > 0 ? (
        <ul className="mt-4 flex flex-col gap-1">
          {analysis.warnings.map((warning) => (
            <li key={warning} className="text-xs text-neutral-500">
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
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="You spend now" value={`${money(totals.currentMonthlyCost)}/mo`} />
        <Stat label="Optimised" value={`${money(totals.optimisedMonthlyCost)}/mo`} />
        <Stat label="Annual saving" value={money(totals.annualSavings)} tone="accent" />
      </div>

      {report.verdict === "big_win" ? (
        <section className="rounded-2xl bg-neutral-900 p-6 text-white">
          <h2 className="text-xl font-semibold">{money(totals.monthlySavings)} a month is worth a conversation</h2>
          <p className="mt-2 max-w-2xl text-sm text-neutral-300">
            At this size, most of the saving comes from committed capacity: Meterline sells LLM capacity in advance at
            a flat 20% off list, and the routing and caching work above compounds with it. If the number is close to
            right, the next step is a 20 minute call where we check it against your real bill.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <a
              href="#talk"
              className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-neutral-900 hover:bg-neutral-200"
            >
              Book a call about this report
            </a>
            <a
              href="#save"
              className="rounded-xl border border-neutral-700 px-5 py-2.5 text-sm font-semibold text-white hover:border-white"
            >
              Email me the report first
            </a>
          </div>
        </section>
      ) : null}

      {report.verdict === "modest" ? (
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-neutral-900">
            {money(totals.monthlySavings)} a month, {percent(totals.savingsPct)} of the bill
          </h2>
          <p className="mt-2 text-sm text-neutral-700">
            Worth doing, not worth a procurement project. The levers below are the ones that pay; the biggest is
            usually the model swap, and it is reversible in an afternoon.
          </p>
        </section>
      ) : null}

      {report.verdict === "already_efficient" ? (
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-neutral-900">You are already close to the floor</h2>
          <p className="mt-2 text-sm text-neutral-700">
            We found {money(totals.monthlySavings)} a month, which is not enough to be worth changing your stack for.
            That is the honest answer, and it is the one most tools would dress up. What would change it is a price
            drop or a new model in the tier you need, so the useful thing here is a note when that happens.
          </p>
          <a
            href="#notify"
            className="mt-4 inline-block rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-neutral-700"
          >
            Tell me when prices drop for my stack
          </a>
        </section>
      ) : null}

      <LeverChart report={report} />

      {report.lines.map((analysis) => (
        <LineCard key={analysis.line.id} analysis={analysis} />
      ))}

      <section className="rounded-2xl border border-neutral-200 bg-white p-6 text-sm text-neutral-600 shadow-sm">
        <h2 className="text-base font-semibold text-neutral-900">What this assumes</h2>
        <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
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
