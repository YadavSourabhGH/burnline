import { NextResponse } from "next/server";
import { hashIp, clientIp } from "@/lib/http/ip";
import { decideIntake, INTAKE_LIMITS } from "@/lib/http/limits";
import { DEFAULT_INTAKE_MODEL } from "@/lib/intake/prompt";
import { createIntakeClient } from "@/lib/intake/llm";
import { intakeFailureMessage } from "@/lib/intake/messages";
import { describeIntakeIssues, validateIntake } from "@/lib/intake/schema";
import { RepositoryBudget } from "@/lib/reports/budget";
import { getRepository } from "@/lib/reports/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// The intake client gives up at 40 seconds; the function needs headroom above
// that so the timeout is ours to report, not the platform's to kill.
export const maxDuration = 60;

export async function POST(request: Request) {
  let description = "";
  try {
    const body = (await request.json()) as { description?: unknown };
    description = typeof body.description === "string" ? body.description : "";
  } catch {
    return NextResponse.json(
      { ok: false, reason: "bad_request", message: "Send a JSON body with a description." },
      { status: 400 },
    );
  }

  if (description.trim().length === 0) {
    return NextResponse.json(
      { ok: false, reason: "bad_request", message: "Write a sentence about the workload first." },
      { status: 400 },
    );
  }

  const ipHash = hashIp(clientIp(request));
  const repo = getRepository();

  const [ipLastHour, ipToday, accountToday] = await Promise.all([
    repo.countLlmAttemptsForIp(ipHash, 60),
    repo.countLlmAttemptsForIp(ipHash, 60 * 24),
    repo.countLlmAttemptsToday(),
  ]);

  const decision = decideIntake({
    descriptionChars: description.length,
    ipLastHour,
    ipToday,
    accountToday,
  });
  if (!decision.allowed) {
    return NextResponse.json(
      { ok: false, reason: decision.reason, message: decision.message },
      { status: decision.reason === "too_long" ? 413 : 429 },
    );
  }

  const client = createIntakeClient({
    apiKey: process.env.LLM_API_KEY,
    model: process.env.LLM_MODEL ?? DEFAULT_INTAKE_MODEL,
    budget: new RepositoryBudget(repo, ipHash),
  });

  const result = await client.extract(description);

  if (!result.ok) {
    // A diagnostic row, so failures are visible without eating the allowance.
    await repo.recordLlmAttempt(ipHash, result.reason);
    return NextResponse.json({
      ok: false,
      reason: result.reason,
      message: intakeFailureMessage(result.reason),
    });
  }

  const validated = validateIntake(result.raw);
  if (!validated.ok) {
    await repo.recordLlmAttempt(ipHash, "schema");
    return NextResponse.json({
      ok: false,
      reason: "schema",
      message: describeIntakeIssues(validated.issues),
      issues: validated.issues,
    });
  }

  return NextResponse.json({
    ok: true,
    lines: validated.lines,
    inferred: validated.inferred,
    notes: validated.notes,
    model: result.model,
    latencyMs: result.latencyMs,
    limits: { accountPerDay: INTAKE_LIMITS.accountPerDay },
  });
}
