import {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
} from '@api/graphql.js';
import type { BusinessPartnerPortalExtractionStepTwoFieldRead } from '../../../shared/extraction-step-two/business-partner-portal-extraction-step-two-reconciliation.types.js';

type Reads = readonly BusinessPartnerPortalExtractionStepTwoFieldRead[] | null;

/**
 * The discrepancy of a header field: `true` when the step 2 read of the same scope, origin and code
 * is discrepant, null otherwise (also without reads). `true` or null, never `false`: the engine's
 * `EXISTS` counts `false` as present, so only null lets `EXISTS` / `NOT_EXISTS` mean what they say.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-027
 */
export function businessPartnerPortalPurchaseInvoiceScalarDiscrepancyFact(
  reads: Reads,
  field: {
    scope: BusinessPartnerPortalExtractionFieldScopeEnum;
    origin: BusinessPartnerPortalExtractionFieldOriginEnum;
    code: string;
  },
): true | null {
  return reads?.some(
    (entry) =>
      entry.scope === field.scope &&
      entry.origin === field.origin &&
      entry.code === field.code &&
      entry.isDiscrepant,
  )
    ? true
    : null;
}

/**
 * The discrepancy of a line field: one value per position step 2 read, in ascending position
 * number, `true` for a discrepant position and null for the others. An empty list without reads or
 * for a field step 2 did not read: a line field must resolve to a list, and an empty one never holds.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-027
 */
export function businessPartnerPortalPurchaseInvoiceLineDiscrepancyFact(
  reads: Reads,
  field: { origin: BusinessPartnerPortalExtractionFieldOriginEnum; code: string },
): (true | null)[] {
  return (reads ?? [])
    .filter(
      (entry) =>
        entry.scope === BusinessPartnerPortalExtractionFieldScopeEnum.LINE &&
        entry.origin === field.origin &&
        entry.code === field.code,
    )
    .toSorted((a, b) => (a.positionNumber ?? 0) - (b.positionNumber ?? 0))
    .map((entry) => (entry.isDiscrepant ? true : null));
}
