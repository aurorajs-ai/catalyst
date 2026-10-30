import type { BusinessPartnerPortalPurchaseInvoiceSendError } from '@bridges/business-partner-portal/purchase-invoice-sending/index.js';
import { UnrecoverableError } from 'bullmq';

/**
 * A send failure a retry cannot fix. It extends BullMQ's `UnrecoverableError`, so the job fails at
 * once instead of burning its attempts, and it keeps the original failure so `onWorkerFailed` can
 * trace its kind, status and messages (the BullMQ error alone carries only a message).
 */
export class BusinessPartnerPortalPurchaseInvoiceSendUnrecoverableError extends UnrecoverableError {
  constructor(readonly failure: BusinessPartnerPortalPurchaseInvoiceSendError) {
    super(failure.message);
  }
}
