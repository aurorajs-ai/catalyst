import {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
} from '@api/graphql.js';
import type { BusinessPartnerPortalExtractionStepTwoFieldRead } from '../../../shared/extraction-step-two/business-partner-portal-extraction-step-two-reconciliation.types.js';

type Reads = readonly BusinessPartnerPortalExtractionStepTwoFieldRead[] | null;

type Field = {
  scope: BusinessPartnerPortalExtractionFieldScopeEnum;
  origin: BusinessPartnerPortalExtractionFieldOriginEnum;
  code: string;
};

const isDiscrepantRead = (
  entry: BusinessPartnerPortalExtractionStepTwoFieldRead,
  field: Field,
): boolean =>
  entry.scope === field.scope &&
  entry.origin === field.origin &&
  entry.code === field.code &&
  entry.isDiscrepant;

/**
 * The discrepancy of a HEADER dictionary field: `true` when the step 2 read of the same scope,
 * origin and code is discrepant, `false` otherwise, also when the item carries no reads (every
 * evaluation after the first one following step 2). Never null: the field is an OPTIONS Yes/No.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-027
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-033
 */
export function businessPartnerPortalPurchaseInvoiceScalarDiscrepancyFact(
  reads: Reads,
  field: Field,
): boolean {
  return reads?.some((entry) => isDiscrepantRead(entry, field)) ?? false;
}

/**
 * The discrepancy of a LINE dictionary field: one boolean per position, in the order of the given
 * positions (the caller orders them by `positionNumber`). A position is `true` when the read of
 * the same scope, origin and code matched by `positionId` is discrepant, `false` otherwise, so
 * the list keeps one entry per line even without reads. An invoice without positions gives `[]`.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-027
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-033
 */
export function businessPartnerPortalPurchaseInvoiceLineDiscrepancyFact(
  reads: Reads,
  field: Field,
  positions: readonly { id: string }[],
): boolean[] {
  const discrepantPositionIds = new Set(
    (reads ?? [])
      .filter((entry) => isDiscrepantRead(entry, field))
      .map((entry) => entry.positionId),
  );

  return positions.map((position) => discrepantPositionIds.has(position.id));
}
