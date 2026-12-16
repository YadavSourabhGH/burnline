import Link from "next/link";
import { MODELS, PROVIDER_LABELS } from "@/lib/pricing/catalog";

const PROVIDER_COUNT = Object.keys(PROVIDER_LABELS).length;

export default function Home() {
  return (
    <main id="main" className="mx-auto max-w-3xl px-6 py-20 sm:py-28">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-600">
        A free tool by Meterline
      </p>
      <h1 className="display mt-5 max-w-2xl text-5xl leading-[1.02] text-neutral-900 sm:text-7xl">
        See what your LLM stack should cost.
      </h1>
      <p className="mt-6 max-w-xl text-lg leading-relaxed text-neutral-700">
        Describe the traffic. Burnline prices it against {MODELS.length} models from {PROVIDER_COUNT} providers, names
        the ones that would hold up, and puts a number on the levers you are not pulling.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Link
          href="/build"
          className="rounded-lg bg-neutral-900 px-5 py-3 text-sm font-semibold text-white hover:bg-neutral-700"
        >
          Check my spend
        </Link>
        <Link
          href="/build?ai=1"
          className="rounded-lg border border-neutral-400 px-5 py-3 text-sm font-semibold text-neutral-900 hover:border-neutral-900"
        >
          Describe it in plain English
        </Link>
      </div>

      <dl className="mt-16 grid grid-cols-1 gap-x-8 gap-y-6 border-t border-[var(--rule)] pt-8 sm:grid-cols-3">
        <div>
          <dt className="text-sm font-medium text-neutral-900">No login, no card</dt>
          <dd className="mt-1 text-sm leading-relaxed text-neutral-600">
            The report is public to anyone with the link. Email is only asked for if you want it saved.
          </dd>
        </div>
        <div>
          <dt className="text-sm font-medium text-neutral-900">Maths, not a model</dt>
          <dd className="mt-1 text-sm leading-relaxed text-neutral-600">
            A model reads your description. It never touches the maths, and every price has a source and a date.
          </dd>
        </div>
        <div>
          <dt className="text-sm font-medium text-neutral-900">Honest when it is boring</dt>
          <dd className="mt-1 text-sm leading-relaxed text-neutral-600">
            If your stack is already lean, the report says so instead of inventing a saving.
          </dd>
        </div>
      </dl>
    </main>
  );
}
