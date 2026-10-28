import { MAILBOX_INBOX_FOLDER } from '@aurora/modules/mailbox/index.js';

// Folders are bounded-context constants, not per-entity columns: every legal entity's mailbox is
// read from its Inbox and a handled mail moves to this subfolder, which must exist in the mailbox.
export const BUSINESS_PARTNER_PORTAL_MAILBOX_PROCESSED_FOLDER = `${MAILBOX_INBOX_FOLDER}/Processed`;

export const BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_JOB_NAME = 'ingest';

export interface BusinessPartnerPortalMailboxIngestionJobPayload {
  legalEntityId: string;
}

export const BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_OUTCOME = {
  // Every mail of the Inbox was handled.
  COMPLETED: 'COMPLETED',
  // The legal entity is not (or no longer) eligible for ingestion; nothing was read or written.
  SKIPPED: 'SKIPPED',
  // The mailbox rejected its credentials (or its secret could not be decrypted) and was reported to the catalog.
  CONFIGURATION_INCOMPLETE: 'CONFIGURATION_INCOMPLETE',
} as const;

export type BusinessPartnerPortalMailboxIngestionOutcome =
  (typeof BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_OUTCOME)[keyof typeof BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_OUTCOME];
