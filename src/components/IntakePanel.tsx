"use client";

import { useState } from "react";
import type { WorkloadLine } from "@/lib/pricing/types";

const PLACEHOLDER =
  "We run about 400k support chats a month on Claude Sonnet 5.5. Prompts are around 1,800 tokens because the policy document is pasted at the top, and answers are about 250. A third of the traffic is overnight tickets nobody reads until morning.";

interface IntakeResponse {
  ok: boolean;
  lines?: WorkloadLine[];
  inferred?: Record<string, string[]>;
  message?: string;
  reason?: string;
  latencyMs?: number;
}

interface IntakePanelProps {
  readonly onExtracted: (lines: WorkloadLine[], inferred: Record<number, string[]>) => void;
}

type Status = "idle" | "loading" | "error" | "done";

export function IntakePanel({ onExtracted }: IntakePanelProps) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [tookMs, setTookMs] = useState<number | null>(null);

  async function read() {
    setStatus("loading");
    setMessage("");
    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ description: text }),
      });
      const payload = (await response.json()) as IntakeResponse;

      if (!response.ok || !payload.ok || !payload.lines) {
        setStatus("error");
        setMessage(payload.message ?? "That did not come back as a workload. The form below does the same maths.");
        return;
      }

      const byIndex: Record<number, string[]> = {};
      Object.entries(payload.inferred ?? {}).forEach(([path, fields]) => {
        const index = Number(path.split(".")[1] ?? "0");
        byIndex[index] = fields;
      });
      onExtracted(payload.lines, byIndex);
      setStatus("done");
      setTookMs(payload.latencyMs ?? null);
      setMessage("Read it. Check the fields marked as guessed, then run the numbers.");
    } catch {
      setStatus("error");
      setMessage("Could not reach the reader. The form below works without it.");
    }
  }

  const remaining = 1200 - text.length;

  return (
    <section aria-labelledby="intake-heading" className="rounded-xl border border-[var(--rule)] bg-white p-6">
      <h2 id="intake-heading" className="display text-2xl text-neutral-900">
        Or describe it in plain English
      </h2>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-neutral-600">
        A model reads this and fills the form in below. It never touches the maths. Fields it had to guess are marked
        so you can correct them before anything is priced.
      </p>

      <label htmlFor="intake-text" className="mt-4 block text-sm font-medium text-neutral-800">
        What are you running?
      </label>
      <textarea
        id="intake-text"
        value={text}
        onChange={(event) => setText(event.target.value.slice(0, 1200))}
        rows={4}
        placeholder={PLACEHOLDER}
        aria-describedby="intake-help"
        className="mt-1 w-full rounded-lg border border-neutral-400 bg-white px-3 py-2 text-sm text-neutral-900 outline-none focus:border-neutral-900"
      />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={read}
          disabled={status === "loading" || text.trim().length < 10}
          className="min-h-11 rounded-lg bg-neutral-900 px-5 py-3 text-sm font-semibold text-white hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {status === "loading" ? "Reading it…" : "Read this"}
        </button>
        <p id="intake-help" className="text-xs leading-relaxed text-neutral-600">
          {status === "loading"
            ? "Free models are slow and sometimes busy. This can take up to forty seconds."
            : `${remaining} characters left. Free model, so it can be rate limited; the form always works.`}
        </p>
      </div>

      <p
        role="status"
        aria-live="polite"
        className={`mt-3 text-sm ${status === "error" ? "text-[#9a3412]" : "text-neutral-700"}`}
      >
        {message}
        {status === "done" && tookMs ? ` (${(tookMs / 1000).toFixed(1)}s)` : ""}
      </p>
    </section>
  );
}
