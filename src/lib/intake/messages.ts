import type { IntakeFailure } from "./llm";

/**
 * One message per failure, written for the person who is about to be sent to
 * the form. Each says what happened and what to do, and none of them blames
 * the user for a provider problem.
 */
export const INTAKE_FAILURE_MESSAGES: Record<IntakeFailure, string> = {
  not_configured:
    "Reading plain English is switched off on this deployment, so the form is the way in. Same maths, no model.",
  paid_model_refused:
    "This deployment only uses free models, and the configured one is not free. The form still works.",
  too_long: "That description is too long. Cut it down, or fill the form in directly.",
  budget_exhausted:
    "The free reading allowance for today is used up. The form does the same maths, and it does not need a model.",
  provider_rate_limited:
    "The model provider is rate limiting us right now. Try again in a minute, or fill the form in and skip the wait.",
  timeout: "Reading that took too long. The form is faster than waiting on a retry.",
  provider_error: "The model provider returned an error. The form does the same maths without it.",
  invalid_json: "The model answered with something that was not a workload. The form is the reliable path.",
  truncated: "The model ran out of room before it finished. Try a shorter description, or use the form.",
};

export function intakeFailureMessage(reason: IntakeFailure): string {
  return INTAKE_FAILURE_MESSAGES[reason];
}
