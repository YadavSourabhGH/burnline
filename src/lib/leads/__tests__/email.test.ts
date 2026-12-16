import { describe, expect, it, vi } from "vitest";
import { NoopEmailSender, createEmailSender, createResendSender, reportEmailBody } from "@/lib/leads/email";

const sample = {
  to: "lead@example.com",
  reportUrl: "https://burnline.example/r/abc123",
  monthlySavings: 2_400,
  annualSavings: 28_800,
};

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as Response;
}

describe("report email", () => {
  it("uses a no-op sender when no key is configured, and records the request", async () => {
    const sender = createEmailSender({ apiKey: undefined, from: undefined });
    expect(sender).toBeInstanceOf(NoopEmailSender);
    const outcome = await sender.sendReport(sample);
    expect(outcome.status).toBe("skipped");
  });

  it("puts the savings in the subject line, because that is the whole email", () => {
    const body = reportEmailBody(sample);
    expect(body.subject).toContain("$2,400");
    expect(body.text).toContain(sample.reportUrl);
    expect(body.text).toContain("$28,800");
  });

  it("posts to Resend with the configured sender and recipient", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ id: "email_123" }));
    const sender = createResendSender({
      apiKey: "key",
      from: "reports@burnline.dev",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    const outcome = await sender.sendReport(sample);
    expect(outcome).toEqual({ status: "sent", id: "email_123" });
    const call = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    const payload = JSON.parse(String(call[1].body)) as { from: string; to: string[] };
    expect(call[0]).toBe("https://api.resend.com/emails");
    expect(payload.from).toBe("reports@burnline.dev");
    expect(payload.to).toEqual(["lead@example.com"]);
  });

  it("reports a provider failure without throwing, so lead capture still succeeds", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ message: "nope" }, 422));
    const sender = createResendSender({
      apiKey: "key",
      from: "reports@burnline.dev",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    const outcome = await sender.sendReport(sample);
    expect(outcome.status).toBe("failed");
    if (outcome.status !== "failed") return;
    expect(outcome.reason).toContain("422");
  });
});
