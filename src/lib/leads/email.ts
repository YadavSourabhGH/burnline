/**
 * Transactional email for the saved report, behind an interface so the rest of
 * the product does not care which provider is behind it. The default is a
 * no-op: with no key configured the app records that an email was requested
 * and sends nothing, which is what keeps local development and CI honest
 * without a provider account.
 */

export interface ReportEmail {
  readonly to: string;
  readonly company?: string;
  readonly reportUrl: string;
  readonly monthlySavings: number;
  readonly annualSavings: number;
}

export type EmailOutcome =
  | { readonly status: "sent"; readonly id?: string }
  | { readonly status: "skipped"; readonly reason: string }
  | { readonly status: "failed"; readonly reason: string };

export interface EmailSender {
  sendReport(email: ReportEmail): Promise<EmailOutcome>;
}

export class NoopEmailSender implements EmailSender {
  readonly sent: ReportEmail[] = [];
  constructor(private readonly reason = "no email provider configured") {}
  async sendReport(email: ReportEmail): Promise<EmailOutcome> {
    this.sent.push(email);
    return { status: "skipped", reason: this.reason };
  }
}

export function formatUsd(value: number): string {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

export function reportEmailBody(email: ReportEmail): { subject: string; text: string } {
  const monthly = formatUsd(email.monthlySavings);
  const annual = formatUsd(email.annualSavings);
  return {
    subject: `Your Burnline report: ${monthly} a month on the table`,
    text: [
      `Your report is saved: ${email.reportUrl}`,
      "",
      `Current estimate: ${monthly} a month, or ${annual} a year, that your workload does not need to cost.`,
      "",
      "The report lists each line, the model we would move it to, and the five levers in the order we apply them. Nothing in it is an estimate from a language model: it is arithmetic on published prices, and every price has a source and a date.",
      "",
      "If any of it looks wrong, reply to this email and tell me which line. That is the most useful thing you can send back.",
      "",
      "Burnline, by Meterline.",
    ].join("\n"),
  };
}

export interface ResendConfig {
  readonly apiKey: string | undefined;
  readonly from: string | undefined;
  readonly fetchImpl?: typeof fetch;
}

/** Resend sender. Only constructed when a key and a from address exist. */
export function createResendSender(config: ResendConfig): EmailSender {
  const fetchImpl = config.fetchImpl ?? fetch;
  return {
    async sendReport(email: ReportEmail): Promise<EmailOutcome> {
      if (!config.apiKey || !config.from) {
        return { status: "skipped", reason: "resend not configured" };
      }
      const body = reportEmailBody(email);
      try {
        const response = await fetchImpl("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${config.apiKey}`,
          },
          body: JSON.stringify({
            from: config.from,
            to: [email.to],
            subject: body.subject,
            text: body.text,
          }),
        });
        if (!response.ok) {
          return { status: "failed", reason: `${response.status} ${(await response.text()).slice(0, 200)}` };
        }
        const payload = (await response.json()) as { id?: string };
        return { status: "sent", id: payload.id };
      } catch (error) {
        return { status: "failed", reason: error instanceof Error ? error.message : String(error) };
      }
    },
  };
}

/** Picks the real sender when it is configured, and a no-op when it is not. */
export function createEmailSender(config: ResendConfig): EmailSender {
  if (config.apiKey && config.from) return createResendSender(config);
  return new NoopEmailSender();
}
