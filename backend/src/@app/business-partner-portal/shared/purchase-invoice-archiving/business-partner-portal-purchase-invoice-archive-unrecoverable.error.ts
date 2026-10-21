import type { BusinessPartnerPortalPurchaseInvoiceArchiveError } from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import { UnrecoverableError } from 'bullmq';

/**
 * An archive failure a retry cannot fix (a configuration error of the legal entity). It extends
 * BullMQ's `UnrecoverableError`, so the job fails at once instead of burning its attempts, and it
 * keeps the original failure so `onWorkerFailed` can trace its code (the BullMQ error alone carries
 * only a message).
 */
export class BusinessPartnerPortalPurchaseInvoiceArchiveUnrecoverableError extends UnrecoverableError {
  constructor(readonly failure: BusinessPartnerPortalPurchaseInvoiceArchiveError) {
    super(failure.message);
  }
}
