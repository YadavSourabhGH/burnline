"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { ReportView } from "@/components/ReportView";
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
    <main className="mx-auto max-w-4xl px-6 py-12">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/" className="text-sm font-semibold tracking-wide text-neutral-500 uppercase hover:text-neutral-900">
            Burnline
          </Link>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-neutral-900">Your report</h1>
        </div>
        <Link
          href="/build"
          className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-800 hover:border-neutral-900"
        >
          Edit the workload
        </Link>
      </header>

      {!report ? (
        <p className="rounded-2xl border border-neutral-200 bg-white p-6 text-neutral-700 shadow-sm">
          There is no workload saved in this browser yet.{" "}
          <Link href="/build" className="font-semibold underline underline-offset-4">
            Describe one
          </Link>{" "}
          and the report appears here.
        </p>
      ) : null}

      {report ? <ReportView report={report} /> : null}
    </main>
  );
}
