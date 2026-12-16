"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
        <p className="mt-2 max-w-2xl text-neutral-600">
          One line per model you run. The form keeps what you type across a reload, so you can go and find the numbers
          in your console and come back.
        </p>
      </header>

      <WorkloadForm
        lines={lines}
        onChange={update}
        onSubmit={() => {
          setWorkload(lines);
          router.push("/report");
        }}
      />
    </main>
  );
}
