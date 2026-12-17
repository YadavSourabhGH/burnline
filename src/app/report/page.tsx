"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { ReportView } from "@/components/ReportView";
import { SaveShare } from "@/components/SaveShare";
import { analyseWorkload } from "@/lib/engine/optimise";
import {
  getWorkloadServerSnapshot,
  getWorkloadSnapshot,
  subscribeWorkload,
} from "@/lib/workload/storage";

export default function ReportPage() {
  const lines = useSyncExternalStore(subscribeWorkload, getWorkloadSnapshot, getWorkloadServerSnapshot);
  const report = useMemo(() => (lines ? analyseWorkload({ lines }) : null), [lines]);

  return (
    <main id="main" className="mx-auto max-w-4xl px-6 py-12">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/" className="inline-block py-2 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-600 hover:text-neutral-900">
            Burnline
          </Link>
          <h1 className="display mt-3 text-4xl text-neutral-900">Your report</h1>
        </div>
        <Link
          href="/build"
          className="min-h-11 rounded-lg border border-neutral-400 px-4 py-2 text-sm font-semibold text-neutral-900 hover:border-neutral-900"
        >
          Edit the workload
        </Link>
      </header>

      {!report ? (
        <section className="rounded-xl border border-[var(--rule)] bg-white p-8">
          <h2 className="display text-2xl text-neutral-900">Nothing to report yet</h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-neutral-700">
            This report lives in the browser you filled it in. Describe a workload and the numbers appear here, with a
            link you can share once it is saved.
          </p>
          <Link
            href="/build"
            className="mt-5 inline-block min-h-11 rounded-lg bg-neutral-900 px-5 py-3 text-sm font-semibold text-white hover:bg-neutral-700"
          >
            Describe a workload
          </Link>
        </section>
      ) : null}

      {report ? (
        <>
          <ReportView report={report} />
          <div className="mt-8">
            <SaveShare lines={lines ?? []} source="manual" />
          </div>
        </>
      ) : null}
    </main>
  );
}
