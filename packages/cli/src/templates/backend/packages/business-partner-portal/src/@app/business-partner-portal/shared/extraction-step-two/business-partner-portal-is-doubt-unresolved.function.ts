import {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
} from '@api/graphql.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_OUTCOME as OUTCOME,
  type BusinessPartnerPortalExtractionStepTwoFieldRead,
} from './business-partner-portal-extraction-step-two-reconciliation.types.js';

/**
 * Whether step 2 left the doubt of a doubtful invoice standing: some doubt-causing header field
 * was not found, differs from what step 1 read, or has no entry at all (it was never asked).
 * `EQUAL`, `REPLACED` without discrepancy and `KEPT_HUMAN_CORRECTION` confirm a field: a person
 * already decided the last one. Pure, over the in-memory reconciliation, never over the trace.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-061
 */
export function businessPartnerPortalIsDoubtUnresolved(
  entries: readonly BusinessPartnerPortalExtractionStepTwoFieldRead[],
  doubtCausingCodes: readonly string[],
): boolean {
  return doubtCausingCodes.some((code) => {
    const entry = entries.find(
      (candidate) =>
        candidate.scope === BusinessPartnerPortalExtractionFieldScopeEnum.HEADER &&
        candidate.origin === BusinessPartnerPortalExtractionFieldOriginEnum.FIXED &&
        candidate.code === code,
    );

    // A discrepancy counts only when step 2 replaced the step 1 value; with EQUAL or
    // KEPT_HUMAN_CORRECTION the current value is a person's, and it stands.
    return (
      !entry ||
      entry.outcome === OUTCOME.NOT_FOUND ||
      (entry.outcome === OUTCOME.REPLACED && entry.isDiscrepant)
    );
  });
}
