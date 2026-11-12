/**
 * The header fixed fields the step 2 reconciliation reads and may correct: the key identifiers and
 * the figures of `subtotal + taxAmount = totalAmount`. Nothing else is reconciled.
 */
export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_RECONCILED_FIELDS = [
  'supplierInvoiceNumber',
  'invoiceDate',
  'supplierTin',
  'currencyCode',
  'subtotal',
  'taxAmount',
  'totalAmount',
] as const;

export type BusinessPartnerPortalExtractionStepTwoReconciledField =
  (typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_RECONCILED_FIELDS)[number];

/** The three amounts of the reconciliation: each one must come with an operation the code can check. */
export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_RECONCILED_AMOUNT_FIELDS = [
  'subtotal',
  'taxAmount',
  'totalAmount',
] as const;
