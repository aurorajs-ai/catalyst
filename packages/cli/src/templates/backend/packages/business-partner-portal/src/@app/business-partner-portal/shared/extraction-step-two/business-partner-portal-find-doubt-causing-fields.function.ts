import type { BusinessPartnerPortalExtractionStepTwoSnapshot } from './business-partner-portal-extraction-step-two-values.types.js';

/**
 * The header fields behind the OCR document classification: it takes the lowest confidence of
 * `InvoiceId`, `InvoiceTotal` and `InvoiceDate`, which are these columns once mapped.
 */
export const BUSINESS_PARTNER_PORTAL_DOUBT_KEY_FIELD_CODES = [
  'supplierInvoiceNumber',
  'invoiceDate',
  'totalAmount',
] as const;

/**
 * The key fields whose stored step 1 confidence is under the doubt threshold: the ones that made
 * the document `DOUBTFUL`, recomputed from persisted data instead of stored. Pure; the caller
 * decides whether the invoice is doubtful at all. Mirrors the classifier: a key field with a
 * `null` or missing confidence counts as confidence 0, so it is a causing field.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-061
 * @rule BR-BPP-SUPPLIER-DOCUMENT-024
 */
export function businessPartnerPortalFindDoubtCausingFields(
  snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot | null,
  doubtThreshold: number,
): string[] {
  if (!snapshot) {
    return [];
  }

  return BUSINESS_PARTNER_PORTAL_DOUBT_KEY_FIELD_CODES.filter((code) => {
    const confidence = snapshot.header.confidence[code] ?? 0;

    return confidence < doubtThreshold;
  });
}
