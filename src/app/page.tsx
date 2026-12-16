import { MODELS } from "@/lib/pricing/catalog";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-6 px-6 py-24">
      <p className="text-sm font-medium tracking-wide text-neutral-500 uppercase">Meterline</p>
      <h1 className="text-5xl font-semibold tracking-tight">See what your LLM stack should cost.</h1>
      <p className="max-w-xl text-lg text-neutral-600">
        Burnline reads your workload, prices it against {MODELS.length} models across seven providers, and
        shows which levers you are leaving on the table. Free, no login, and the maths is not a language model.
      </p>
      <p className="text-sm text-neutral-500">Day 1: the cost engine and its price catalogue are in place.</p>
    </main>
  );
}
