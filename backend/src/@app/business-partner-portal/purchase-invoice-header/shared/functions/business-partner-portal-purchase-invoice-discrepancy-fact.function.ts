import {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
} from '@api/graphql.js';
import type { BusinessPartnerPortalExtractionStepTwoFieldRead } from '../../../shared/extraction-step-two/business-partner-portal-extraction-step-two-reconciliation.types.js';

type Reads = readonly BusinessPartnerPortalExtractionStepTwoFieldRead[] | null;

/**
 * The discrepancy of a dictionary field: `true` when the step 2 read of the same scope, origin and
 * code is discrepant (for a LINE field: when ANY position is), null otherwise (also without reads).
 * `true` or null, never `false` nor a list: the engine's `EXISTS` counts `false` as present and a
 * line field is quantified per position, so only a scalar null lets `EXISTS` / `NOT_EXISTS` mean
 * "some line is discrepant" / "no line is discrepant".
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
