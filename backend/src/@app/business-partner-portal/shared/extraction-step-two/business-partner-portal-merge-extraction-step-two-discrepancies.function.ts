import type { BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-step-two-discrepancy.types.js';
import type { BusinessPartnerPortalExtractionStepTwoFieldRead } from './business-partner-portal-extraction-step-two-reconciliation.types.js';

/**
 * The `stepTwoDiscrepancies` list after a run. A run asks only what is new, so its entries cover
 * only part of the profile: a field it read replaces its previous entries (it may have stopped
 * being discrepant), and a field it did not read keeps the one it had. A manual entry to
 * `EXTRACTED` still empties the list before the run (BR-BPP-PURCHASE-INVOICE-HEADER-048), so the
 * merge only carries over discrepancies nobody reviewed. Pure.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-048
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-076
 */
export function businessPartnerPortalMergeExtractionStepTwoDiscrepancies(input: {
  previous: readonly BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy[];
  entries: readonly BusinessPartnerPortalExtractionStepTwoFieldRead[];
}): BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy[] {
  const fieldKey = ({
    scope,
    origin,
    code,
  }: Pick<BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy, 'scope' | 'origin' | 'code'>) =>
    `${scope}:${origin}:${code}`;
  const readFields = new Set(input.entries.map(fieldKey));

  return [
    ...input.previous.filter((discrepancy) => !readFields.has(fieldKey(discrepancy))),
    ...input.entries
      .filter(({ isDiscrepant }) => isDiscrepant)
      .map(({ scope, origin, code, positionId }) => ({ scope, origin, code, positionId })),
  ];
}
