import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getModel } from "@/lib/pricing/catalog";
import { money, percent } from "@/lib/format";
import { getRepository } from "@/lib/reports/repository";
import { toPublicReport } from "@/lib/reports/public";

export const dynamic = "force-dynamic";

async function loadReport(id: string) {
  const stored = await getRepository().getReport(id);
  return stored ? toPublicReport(stored) : null;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const report = await loadReport(id);
  if (!report) return { title: "Report not found | Burnline" };

  const savings = money(report.totals.monthlySavings);
  const title = `${savings} a month on the table | Burnline`;
  const description = `${money(report.totals.currentMonthlyCost)} a month today, ${money(
    report.totals.optimisedMonthlyCost,
  )} after right-sizing the models and using the pricing levers. Priced from published rates.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      images: [{ url: `/r/${id}/opengraph-image`, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`/r/${id}/opengraph-image`],
    },
  };
}

export default async function PublicReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = await loadReport(id);
  if (!report) notFound();

  return (
    <main id="main" className="mx-auto max-w-3xl px-6 py-12">
      <header className="flex flex-wrap items-baseline justify-between gap-3">
        <Link
          href="/"
          className="inline-block py-2 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-600 hover:text-neutral-900"
        >
          Burnline
        </Link>
        <p className="text-xs text-neutral-600">
          Shared report, {new Date(report.createdAt).toISOString().slice(0, 10)}
        </p>
      </header>

      <h1 className="display mt-6 text-4xl leading-tight text-neutral-900">
        {money(report.totals.monthlySavings)} a month on the table
      </h1>
      <p className="mt-2 max-w-2xl text-neutral-700">
        {money(report.totals.currentMonthlyCost)} a month today, {money(report.totals.optimisedMonthlyCost)} after
        right-sizing the models and pulling the pricing levers. That is {percent(report.totals.savingsPct)} of the
        bill, or {money(report.totals.annualSavings)} a year.
      </p>

      <dl className="mt-8 grid gap-6 border-t border-[var(--rule)] pt-6 sm:grid-cols-3">
        <div>
          <dt className="text-xs font-medium uppercase tracking-[0.14em] text-neutral-600">Spend now</dt>
          <dd className="tabular mt-1 text-2xl font-semibold text-neutral-900">
            {money(report.totals.currentMonthlyCost)}/mo
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-[0.14em] text-neutral-600">Optimised</dt>
          <dd className="tabular mt-1 text-2xl font-semibold text-neutral-900">
            {money(report.totals.optimisedMonthlyCost)}/mo
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-[0.14em] text-neutral-600">Annual saving</dt>
          <dd className="tabular mt-1 text-2xl font-semibold text-[#c2410c]">
            {money(report.totals.annualSavings)}
          </dd>
        </div>
      </dl>

      <div className="mt-8 overflow-x-auto" role="region" aria-label="Lines in this report" tabIndex={0}>
        <table className="w-full min-w-[560px] text-left text-sm">
          <caption className="sr-only">Each line in this report, current model and recommended model</caption>
          <thead>
            <tr className="text-xs uppercase tracking-[0.12em] text-neutral-600">
              <th scope="col" className="py-2 pr-3 font-medium">Line</th>
              <th scope="col" className="py-2 pr-3 font-medium">Now</th>
              <th scope="col" className="py-2 pr-3 font-medium">Recommended</th>
              <th scope="col" className="py-2 font-medium">Saving</th>
            </tr>
          </thead>
          <tbody>
            {report.lines.map((line, index) => (
              <tr key={`${line.label ?? "line"}-${index}`} className="border-t border-neutral-200">
                <th scope="row" className="py-2 pr-3 font-medium text-neutral-900">
                  {line.label ?? `Line ${index + 1}`}
                  <span className="block text-xs font-normal text-neutral-600">
                    {line.requestsPerMonth.toLocaleString("en-US")} requests, {line.avgInputTokens} in /{" "}
                    {line.avgOutputTokens} out
                  </span>
                </th>
                <td className="py-2 pr-3 text-neutral-700">
                  {getModel(line.currentModelId).label}
                  <span className="tabular block text-xs text-neutral-600">{money(line.currentMonthlyCost)}/mo</span>
                </td>
                <td className="py-2 pr-3 text-neutral-700">
                  {getModel(line.recommendedModelId).label}
                  <span className="tabular block text-xs text-neutral-600">
                    {money(line.recommendedMonthlyCost)}/mo
                  </span>
                </td>
                <td className="tabular py-2 font-semibold text-neutral-900">{money(line.monthlySavings)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="mt-10 rounded-xl border border-[var(--rule)] bg-white p-6">
        <h2 className="display text-2xl text-neutral-900">Run the same numbers on your own stack</h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-neutral-600">
          No login, no card, and the report is yours to share. Prices are the providers&apos; published rates, each
          with a source and a date.
        </p>
        <Link
          href="/build"
          className="mt-4 inline-block min-h-11 rounded-lg bg-neutral-900 px-5 py-3 text-sm font-semibold text-white hover:bg-neutral-700"
        >
          Check my spend
        </Link>
      </section>
    </main>
  );
}
