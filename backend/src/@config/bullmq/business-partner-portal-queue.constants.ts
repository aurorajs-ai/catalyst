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
