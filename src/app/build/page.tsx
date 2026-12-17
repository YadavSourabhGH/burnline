"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IntakePanel } from "@/components/IntakePanel";
import { WorkloadForm } from "@/components/WorkloadForm";
import type { WorkloadLine } from "@/lib/pricing/types";
import {
  getWorkloadServerSnapshot,
  getWorkloadSnapshot,
  newLine,
  setWorkload,
  subscribeWorkload,
} from "@/lib/workload/storage";

const EMPTY: WorkloadLine[] = [newLine("line-1")];

export default function BuildPage() {
  const router = useRouter();
  const stored = useSyncExternalStore(subscribeWorkload, getWorkloadSnapshot, getWorkloadServerSnapshot);
  const [draft, setDraft] = useState<WorkloadLine[] | null>(null);
  const [inferred, setInferred] = useState<Record<number, string[]>>({});
  const lines = draft ?? stored ?? EMPTY;

  function update(next: WorkloadLine[]) {
    setDraft(next);
    setWorkload(next);
  }

  return (
    <main id="main" className="mx-auto max-w-4xl px-6 py-12">
      <header className="mb-8">
        <Link href="/" className="inline-block py-2 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-600 hover:text-neutral-900">
          Burnline
        </Link>
        <h1 className="display mt-3 text-4xl text-neutral-900">Describe the workload</h1>
        <p className="mt-2 max-w-2xl text-neutral-700">
          One line per model you run. Write it in plain English and let the reader fill the form in, or skip straight
          to the fields. Nothing is lost on a reload.
        </p>
      </header>

      <div className="flex flex-col gap-6">
        <IntakePanel
          onExtracted={(extracted, guessed) => {
            const remapped = extracted.map((line, index) => ({ ...line, id: `line-${index + 1}` }));
            setDraft(remapped);
            setWorkload(remapped);
            setInferred(guessed);
          }}
        />

        <WorkloadForm
          lines={lines}
          inferred={inferred}
          onChange={update}
          onSubmit={() => {
            setWorkload(lines);
            router.push("/report");
          }}
        />
      </div>
    </main>
  );
}
