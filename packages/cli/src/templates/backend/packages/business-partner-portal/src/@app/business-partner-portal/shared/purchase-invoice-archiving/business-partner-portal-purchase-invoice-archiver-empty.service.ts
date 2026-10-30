import type {
  BusinessPartnerPortalPurchaseInvoiceArchiveAcknowledgement,
  BusinessPartnerPortalPurchaseInvoiceArchiveConnectionTestResult,
  BusinessPartnerPortalPurchaseInvoiceArchivePayload,
  IBusinessPartnerPortalPurchaseInvoiceArchiver,
} from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import { Injectable } from '@nestjs/common';

/** The error code a connection test answers while the archive is disabled. */
export const BUSINESS_PARTNER_PORTAL_ARCHIVING_DISABLED_ERROR_CODE = 'ARCHIVING_DISABLED';

/**
 * The adapter of a project with no archive. `isEnabled` is false, so the portal enqueues nothing
 * and the invoice stays in the sent state; `archive` is therefore never called, and refusing it
 * makes a caller that skips the check fail loudly instead of pretending an archive happened.
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceArchiverEmptyService implements IBusinessPartnerPortalPurchaseInvoiceArchiver {
  readonly isEnabled = false;

  async archive(
    _payload: BusinessPartnerPortalPurchaseInvoiceArchivePayload,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceArchiveAcknowledgement> {
    throw new Error('Purchase invoice archiving is disabled: this adapter archives nothing');
  }

  async testConnection(
    _legalEntityId: string,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceArchiveConnectionTestResult> {
    return { success: false, errorCode: BUSINESS_PARTNER_PORTAL_ARCHIVING_DISABLED_ERROR_CODE };
  }
}
