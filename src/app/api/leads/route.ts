import { NextResponse } from "next/server";
import { createEmailSender } from "@/lib/leads/email";
import { getRepository, storageKind } from "@/lib/reports/repository";
import { leadSchema } from "@/lib/reports/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Send a JSON body." }, { status: 400 });
  }

  const parsed = leadSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message: "That email address did not look right.",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  const repo = getRepository();
  const report = await repo.getReport(parsed.data.reportId);
  if (!report) {
    return NextResponse.json({ ok: false, message: "No report with that id." }, { status: 404 });
  }

  const lead = await repo.saveLead({
    reportId: report.id,
    email: parsed.data.email,
    company: parsed.data.company,
    role: parsed.data.role,
    spendBand: parsed.data.spendBand,
  });

  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin;
  const sender = createEmailSender({
    apiKey: process.env.RESEND_API_KEY,
    from: process.env.RESEND_FROM,
  });
  const outcome = await sender.sendReport({
    to: parsed.data.email,
    company: parsed.data.company,
    reportUrl: `${origin}/r/${report.id}`,
    monthlySavings: report.snapshot.monthlySavings,
    annualSavings: report.snapshot.annualSavings,
  });
  await repo.markLeadEmail(lead.id, outcome.status);

  return NextResponse.json({
    ok: true,
    emailStatus: outcome.status,
    // The provider's own words, for whoever is running the deployment. The
    // visitor gets the sentence below instead, because a 403 from an email
    // provider is not their problem to solve.
    emailReason: outcome.status === "failed" ? outcome.reason : undefined,
    // The lead is stored either way; email is a nice-to-have, not the record.
    message:
      outcome.status === "sent"
        ? `Sent to ${parsed.data.email}. The report link is in it.`
        : outcome.status === "skipped"
          ? `Saved. Email sending is off on this deployment, so keep this link: ${origin}/r/${report.id}`
          : `Saved, but the email could not be delivered from this deployment. The link works either way: ${origin}/r/${report.id}`,
    storage: storageKind(),
  });
}
