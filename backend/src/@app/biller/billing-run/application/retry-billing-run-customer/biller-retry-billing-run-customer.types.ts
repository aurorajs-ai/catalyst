/**
 * Payload for `biller/billing-run/retry-billing-run-customer` (design D13), refining the CLI's
 * default `BillerUpdateBillingRunByIdInput` guess per `additional-apis-workflow.md` Phase 1.
 */
export interface BillerRetryBillingRunCustomerPayload {
  runId: string;
  customerId: string;
}
