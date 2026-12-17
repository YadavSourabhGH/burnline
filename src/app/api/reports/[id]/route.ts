import { NextResponse } from "next/server";
import { toPublicReport } from "@/lib/reports/public";
import { getRepository } from "@/lib/reports/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const stored = await getRepository().getReport(id);
  if (!stored) {
    return NextResponse.json({ ok: false, message: "No report with that id." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, report: toPublicReport(stored) });
}
