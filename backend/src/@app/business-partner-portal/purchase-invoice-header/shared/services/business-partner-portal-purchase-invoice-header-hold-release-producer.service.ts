import { RequestContext } from '@aurorajs.dev/core-back';
import { BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_QUEUE } from '@config/bullmq/index.js';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';

import type { BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseJobPayload } from './business-partner-portal-purchase-invoice-header-hold-release.types.js';

export const BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_JOB_NAME = 'release';

const DAY_MS = 24 * 60 * 60 * 1000;

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : JSON.stringify(error);

/**
 * Enqueues the delayed job that releases a held invoice once its hold days pass. Redis keeps a
 * delayed job, so the release survives a backend restart.
 *
 * Call it AFTER the transaction that moved the invoice to BLOCKED commits: a job must not outlive a
 * hold that rolled back. A failed enqueue is logged, never thrown (a missing request context does throw): the invoice stays BLOCKED and
 * the manual release still frees it.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-092
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseProducerService {
  private readonly logger = new Logger(
    BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseProducerService.name,
  );

  constructor(
    @InjectQueue(BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_QUEUE) private readonly queue: Queue,
  ) {}

  async schedule({
    invoiceId,
    days,
    heldAt,
  }: {
    invoiceId: string;
    days: number;
    heldAt: Date;
  }): Promise<void> {
    // Outside the try: a missing context is a wiring bug and must throw, not be logged as a Redis error.
    const jobData = RequestContext.toJobData({
      invoiceId,
    } satisfies BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseJobPayload);

    try {
      // The hold instant in the jobId: a completed job is retained, so a bare invoice id would
      // swallow the enqueue of a later hold of the same invoice. BullMQ forbids ':' in custom ids.
      await this.queue.add(BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_JOB_NAME, jobData, {
        jobId: `${invoiceId}-${heldAt.getTime()}`,
        delay: days * DAY_MS,
      });
    } catch (error) {
      this.logger.error(
        `The automatic release of held purchase invoice ${invoiceId} (${days} days) could not be enqueued; it stays BLOCKED until released by hand. Error: ${errorMessage(error)}`,
      );
    }
  }
}
