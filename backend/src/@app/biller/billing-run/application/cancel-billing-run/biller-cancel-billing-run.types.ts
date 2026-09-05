/**
 * Payload for `biller/billing-run/cancel-billing-run` (design D13/D8), refining the CLI's default
 * `BillerUpdateBillingRunByIdInput` guess per `additional-apis-workflow.md` Phase 1.
 */
export interface BillerCancelBillingRunPayload {
  runId: string;
}
