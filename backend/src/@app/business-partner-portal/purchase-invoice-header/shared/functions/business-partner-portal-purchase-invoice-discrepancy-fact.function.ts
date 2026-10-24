import {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
} from '@api/graphql.js';
import type { BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy } from '../services/business-partner-portal-purchase-invoice-header-step-two-discrepancy.types.js';

type Field = {
  scope: BusinessPartnerPortalExtractionFieldScopeEnum;
  origin: BusinessPartnerPortalExtractionFieldOriginEnum;
  code: string;
};

const isEntryOf = (
  entry: BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy,
  field: Field,
): boolean =>
  entry.scope === field.scope && entry.origin === field.origin && entry.code === field.code;

/**
 * The discrepancy of a HEADER dictionary field: `true` when the persisted `stepTwoDiscrepancies`
 * column holds an entry of the same scope, origin and code, `false` otherwise (also for an empty
 * column). Never null: the field is a BOOLEAN.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-048
 */
export function businessPartnerPortalPurchaseInvoiceScalarDiscrepancyFact(
  discrepancies: readonly BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy[],
  field: Field,
): boolean {
  return discrepancies.some((entry) => isEntryOf(entry, field));
}

/**
 * The discrepancy of a LINE dictionary field: one boolean per position, in the order of the given
 * positions (the caller orders them by `positionNumber`). A position is `true` when the column holds
 * an entry of the same scope, origin and code whose `positionId` is that position, `false`
 * otherwise, so the list keeps one entry per line. An invoice without positions gives `[]`; an entry
 * of a position that no longer exists matches none.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-048
 */
export function businessPartnerPortalPurchaseInvoiceLineDiscrepancyFact(
  discrepancies: readonly BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy[],
  field: Field,
  positions: readonly { id: string }[],
): boolean[] {
  const discrepantPositionIds = new Set(
    discrepancies.filter((entry) => isEntryOf(entry, field)).map((entry) => entry.positionId),
  );

  return positions.map((position) => discrepantPositionIds.has(position.id));
}
