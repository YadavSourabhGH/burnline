import Link from "next/link";
import { MODELS } from "@/lib/pricing/catalog";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-6 px-6 py-24">
      <p className="text-sm font-semibold tracking-wide text-neutral-500 uppercase">Meterline</p>
      <h1 className="text-5xl font-semibold tracking-tight text-neutral-900">
        See what your LLM stack should cost.
      </h1>
      <p className="max-w-xl text-lg text-neutral-600">
        Burnline prices your workload against {MODELS.length} models from seven providers, then shows the levers you
        are leaving on the table. Free, no login, and the maths is arithmetic, not a language model.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link
          href="/build"
          className="rounded-xl bg-neutral-900 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-neutral-700"
        >
          Check my spend
        </Link>
        <Link
          href="/build?ai=1"
          className="rounded-xl border border-neutral-300 px-6 py-3 text-sm font-semibold text-neutral-800 hover:border-neutral-900"
        >
          Describe it in plain English
        </Link>
      </div>
      <p className="text-sm text-neutral-500">
        Takes about a minute. Your numbers stay in your browser until you ask us to save the report.
      </p>
    </main>
  );
}
