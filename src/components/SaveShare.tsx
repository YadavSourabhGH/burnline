"use client";

import { useState } from "react";
import type { WorkloadLine } from "@/lib/pricing/types";

const SPEND_BANDS = [
  { value: "under-500", label: "Under $500 a month" },
  { value: "500-2k", label: "$500 to $2,000" },
  { value: "2k-10k", label: "$2,000 to $10,000" },
  { value: "10k-plus", label: "Over $10,000" },
] as const;

type Band = (typeof SPEND_BANDS)[number]["value"];

interface SaveShareProps {
  readonly lines: readonly WorkloadLine[];
  readonly source: "manual" | "intake";
}

const inputClass =
  "w-full rounded-lg border border-neutral-400 bg-white px-3 py-2 text-sm text-neutral-900 outline-none focus:border-neutral-900";

export function SaveShare({ lines, source }: SaveShareProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [band, setBand] = useState<Band>("2k-10k");
  const [leadStatus, setLeadStatus] = useState("");
  const [copied, setCopied] = useState(false);

  async function save() {
    setSaving(true);
    setSaveError("");
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lines, source }),
      });
      const payload = (await response.json()) as { ok: boolean; id?: string; message?: string };
      if (!payload.ok || !payload.id) {
        setSaveError(payload.message ?? "Could not save that. The numbers on this page are still right.");
        return;
      }
      setUrl(`${window.location.origin}/r/${payload.id}`);
    } catch {
      setSaveError("Could not reach the server. The numbers on this page are still right.");
    } finally {
      setSaving(false);
    }
  }

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function submitLead(event: React.FormEvent) {
    event.preventDefault();
    if (!url) return;
    const id = url.split("/").pop();
    setLeadStatus("Sending…");
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ reportId: id, email, company: company || undefined, role: role || undefined, spendBand: band }),
      });
      const payload = (await response.json()) as { ok: boolean; message?: string };
      setLeadStatus(payload.message ?? (payload.ok ? "Saved." : "That did not go through."));
    } catch {
      setLeadStatus("Could not reach the server. The link above still works.");
    }
  }

  return (
    <section aria-labelledby="share-heading" className="rounded-xl border border-[var(--rule)] bg-white p-6">
      <h2 id="share-heading" className="display text-2xl text-neutral-900">
        Save it, share it
      </h2>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-neutral-600">
        A public link to these numbers, with your email and company left off it. Whoever opens it sees the same report.
      </p>

      {!url ? (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="min-h-11 rounded-lg bg-neutral-900 px-5 py-3 text-sm font-semibold text-white hover:bg-neutral-700 disabled:opacity-40"
          >
            {saving ? "Saving…" : "Save and get a link"}
          </button>
          <p role="status" aria-live="polite" className="text-sm text-[#9a3412]">
            {saveError}
          </p>
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-6">
          <div>
            <label htmlFor="share-url" className="text-sm font-medium text-neutral-800">
              Your report link
            </label>
            <div className="mt-1 flex flex-wrap gap-2">
              <input id="share-url" readOnly value={url} className={`${inputClass} sm:max-w-md`} />
              <button
                type="button"
                onClick={copy}
                className="min-h-11 rounded-lg border border-neutral-400 px-4 py-2 text-sm font-semibold text-neutral-900 hover:border-neutral-900"
              >
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>

          <form onSubmit={submitLead} className="flex flex-col gap-4 border-t border-neutral-200 pt-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="lead-email" className="text-sm font-medium text-neutral-800">
                  Email the link to yourself
                </label>
                <input
                  id="lead-email"
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className={inputClass}
                  placeholder="you@company.com"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="lead-company" className="text-sm font-medium text-neutral-800">
                  Company <span className="font-normal text-neutral-600">(optional)</span>
                </label>
                <input
                  id="lead-company"
                  value={company}
                  onChange={(event) => setCompany(event.target.value)}
                  className={inputClass}
                  maxLength={120}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="lead-role" className="text-sm font-medium text-neutral-800">
                  Your role <span className="font-normal text-neutral-600">(optional)</span>
                </label>
                <input
                  id="lead-role"
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                  className={inputClass}
                  maxLength={120}
                  placeholder="Engineering lead"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="lead-band" className="text-sm font-medium text-neutral-800">
                  Monthly model spend
                </label>
                <select
                  id="lead-band"
                  value={band}
                  onChange={(event) => setBand(event.target.value as Band)}
                  className={inputClass}
                >
                  {SPEND_BANDS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="min-h-11 rounded-lg bg-neutral-900 px-5 py-3 text-sm font-semibold text-white hover:bg-neutral-700"
              >
                Email me the report
              </button>
              <p role="status" aria-live="polite" className="text-sm text-neutral-700">
                {leadStatus}
              </p>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
