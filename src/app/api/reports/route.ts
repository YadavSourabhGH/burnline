import { NextResponse } from "next/server";
import { analyseWorkload } from "@/lib/engine/optimise";
import { toSnapshot } from "@/lib/reports/public";
import { getRepository, storageKind } from "@/lib/reports/repository";
import { parseWorkload } from "@/lib/reports/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Send a JSON body." }, { status: 400 });
  }

  const parsed = parseWorkload(raw);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, issues: parsed.issues }, { status: 400 });
  }

  // Recomputed here rather than trusted from the client, so a stored report
  // cannot contain a figure the browser invented.
  const report = analyseWorkload({ lines: parsed.value.lines });
  const repo = getRepository();
  const stored = await repo.saveReport({
    workload: parsed.value.lines,
    snapshot: toSnapshot(report),
    source: parsed.value.source,
  });

  return NextResponse.json({
    ok: true,
    id: stored.id,
    url: `/r/${stored.id}`,
    storage: storageKind(),
    totals: report.totals,
    verdict: report.verdict,
  });
}
