import type {
  BusinessPartnerPortalPurchaseInvoiceArchiveAcknowledgement,
  BusinessPartnerPortalPurchaseInvoiceArchiveConnectionTestResult,
} from './business-partner-portal-purchase-invoice-archive-acknowledgement.types.js';
import type { BusinessPartnerPortalPurchaseInvoiceArchivePayload } from './business-partner-portal-purchase-invoice-archive-payload.types.js';

/**
 * Consumer-side port: archives ONE purchase invoice that the ERP confirmed (state category `SENT`)
 * in the archive of its legal entity. It copies, never deletes. `archive` returns the
 * acknowledgement or throws `BusinessPartnerPortalPurchaseInvoiceArchiveError`, which says whether a
 * retry can help. The adapter is chosen by code in `@config/business-partner-portal`.
 *
 * `isEnabled` is false for the adapter of a project with no archive: the portal then enqueues
 * nothing and the invoice stays in the sent state, and the legal entity screen offers no connection
 * test.
 */
export interface IBusinessPartnerPortalPurchaseInvoiceArchiver {
  readonly isEnabled: boolean;

  archive(
    payload: BusinessPartnerPortalPurchaseInvoiceArchivePayload,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceArchiveAcknowledgement>;

  /** Tests the archive connection of a legal entity. Never throws for an expected failure. */
  testConnection(
    legalEntityId: string,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceArchiveConnectionTestResult>;
}
