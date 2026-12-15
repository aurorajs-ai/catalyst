import { RequestContext } from '@aurorajs.dev/core-back';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_QUEUE } from '@config/bullmq/index.js';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';
import type { BusinessPartnerPortalPurchaseInvoiceProcessingJobPayload } from './business-partner-portal-purchase-invoice-processing-job.types.js';

export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_JOB_NAME = 'process';

const FINISHED_JOB_STATES: readonly string[] = ['completed', 'failed'];

/**
 * Enqueues the processing job of an invoice that just entered `EXTRACTED`. It is called by the
 * state-entered service AFTER the transaction of the move committed, so the job can never see the
 * invoice before the move, and by the timeout sweep for an invoice that waited too long.
 *
 * At most one live job exists per invoice: the job id is `process-<invoiceId>` (BullMQ forbids ':'),
 * and adding a job whose id already exists is a no-op while that job is waiting, delayed or active.
 * A job with that id that already completed or failed belongs to an earlier entry that ended, so it
 * is removed first: otherwise BullMQ would swallow the new entry (a reprocess).
 *
 * A failed enqueue is logged and never thrown (a missing request context does throw): the caller already committed, and the invoice waits
 * in `EXTRACTED` until the timeout sweep enqueues it again.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-053
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceProcessingProducerService {
  private readonly logger = new Logger(
    BusinessPartnerPortalPurchaseInvoiceProcessingProducerService.name,
  );

  constructor(
    @InjectQueue(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_QUEUE)
    private readonly queue: Queue,
  ) {}

  async enqueue(invoiceId: string): Promise<void> {
    const jobId = `process-${invoiceId}`;
    // Outside the try: a missing context is a wiring bug and must throw, not be logged as a Redis error.
    const jobData = RequestContext.toJobData({
      invoiceId,
    } satisfies BusinessPartnerPortalPurchaseInvoiceProcessingJobPayload);

    try {
      const existing = await this.queue.getJob(jobId);

      if (existing && FINISHED_JOB_STATES.includes(await existing.getState())) {
        await existing.remove();
      }

      await this.queue.add(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_JOB_NAME, jobData, {
        jobId,
      });
    } catch (error) {
      this.logger.error(
        `The processing job of purchase invoice ${invoiceId} could not be enqueued: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
