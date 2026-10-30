export const BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_QUEUE =
  'business-partner-portal-document-extraction';
export const BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_COMPLETED_RETENTION = {
  count: 1000,
  age: 604800,
} as const;
export const BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_FAILED_RETENTION = {
  count: 5000,
  age: 2592000,
} as const;
export const BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_CONCURRENCY = 1;

// One job per legal entity and tick: the job reads that entity's mailbox and receives its invoices.
export const BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_QUEUE =
  'business-partner-portal-mailbox-ingestion';
export const BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_COMPLETED_RETENTION = {
  count: 1000,
  age: 604800,
} as const;
export const BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_FAILED_RETENTION = {
  count: 5000,
  age: 2592000,
} as const;
export const BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_CONCURRENCY = 1;

// One delayed job per hold: it fires when the hold days pass and releases the invoice if it is still held.
export const BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_QUEUE =
  'business-partner-portal-invoice-hold-release';
export const BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_COMPLETED_RETENTION = {
  count: 1000,
  age: 604800,
} as const;
export const BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_FAILED_RETENTION = {
  count: 5000,
  age: 2592000,
} as const;
export const BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_CONCURRENCY = 1;

// One job per invoice waiting in EXTENDING: it reads the step 2 fields with a model.
export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE =
  'business-partner-portal-extraction-step-two';
export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_COMPLETED_RETENTION = {
  count: 1000,
  age: 604800,
} as const;
export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FAILED_RETENTION = {
  count: 5000,
  age: 2592000,
} as const;
export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_CONCURRENCY = 1;

// One job per invoice that entered a READY_TO_SEND category state (APPROVED): it sends the invoice through the send port.
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE =
  'business-partner-portal-purchase-invoice-send';
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_COMPLETED_RETENTION = {
  count: 1000,
  age: 604800,
} as const;
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_FAILED_RETENTION = {
  count: 5000,
  age: 2592000,
} as const;
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_CONCURRENCY = 1;

// One job per invoice the ERP confirmed (category SENT): it copies the invoice file to the archive of
// its legal entity through the archive port. Never enqueued while the archive adapter is disabled.
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE =
  'business-partner-portal-purchase-invoice-archive';
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_COMPLETED_RETENTION = {
  count: 1000,
  age: 604800,
} as const;
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_FAILED_RETENTION = {
  count: 5000,
  age: 2592000,
} as const;
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_CONCURRENCY = 1;

// One job per invoice that entered EXTRACTED: it claims the invoice, runs the checks and, with no issue,
// evaluates the business table.
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_QUEUE =
  'business-partner-portal-purchase-invoice-processing';
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_COMPLETED_RETENTION = {
  count: 1000,
  age: 604800,
} as const;
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_FAILED_RETENTION = {
  count: 5000,
  age: 2592000,
} as const;
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_CONCURRENCY = 1;
