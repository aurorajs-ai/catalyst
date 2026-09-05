/**
 * Payload for `biller/billing-run/launch-billing-run` (design D13), refining the CLI's default
 * `BillerUpdateBillingRunByIdInput` guess per `additional-apis-workflow.md` Phase 1 — this action
 * has nothing to do with updating an existing run by id.
 */
export interface BillerLaunchBillingRunPayload {
  period: string; // 'AAAAMM'
  cycle: string;
  launchedByAccountId: string;
}
