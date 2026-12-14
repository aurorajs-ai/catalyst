import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { RequestContext, uuid } from '@aurorajs.dev/core-back';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE } from '@config/bullmq/index.js';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';
import type { BusinessPartnerPortalPurchaseInvoiceArchiveJobPayload } from './business-partner-portal-purchase-invoice-archive-job.types.js';

export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_JOB_NAME = 'archive';

const FINISHED_JOB_STATES: readonly string[] = ['completed', 'failed'];

const errorOf = (error: unknown): { name: string; message: string } =>
  error instanceof Error
    ? { name: error.name, message: error.message }
    : { name: 'Error', message: String(error) };

/**
 * Enqueues the archive job of an invoice the ERP confirmed. It is called by the sent-event listener
 * AFTER the transaction that moved the invoice to the sent state committed, so the job can never see
 * the invoice before the move.
 *
 * At most one live job exists per invoice: the job id is `archive-<invoiceId>` (BullMQ forbids ':'),
 * and adding a job whose id already exists is a no-op while that job is waiting, delayed or active. A
 * job with that id that already completed or failed belongs to an earlier entry that ended, so it is
 * removed first: otherwise BullMQ would swallow the new entry.
 *
 * A failed enqueue is not swallowed in a log line only: it is traced as `ARCHIVE_FAILED` (kind
 * `ENQUEUE`) so a person sees why the invoice stays in the sent state. Nothing moves and nothing is
 * deleted. A failed enqueue never throws; only a missing request context does.
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceArchiveProducerService {
  private readonly logger = new Logger(
    BusinessPartnerPortalPurchaseInvoiceArchiveProducerService.name,
  );

  constructor(
    @InjectQueue(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE)
    private readonly queue: Queue,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
  ) {}

  async enqueue(invoiceId: string): Promise<void> {
    const jobId = `archive-${invoiceId}`;
    // Outside the try: a missing context is a wiring bug and must throw, not be logged as a Redis error.
    const jobData = RequestContext.toJobData({
      invoiceId,
    } satisfies BusinessPartnerPortalPurchaseInvoiceArchiveJobPayload);

    try {
      const existing = await this.queue.getJob(jobId);

      if (existing && FINISHED_JOB_STATES.includes(await existing.getState())) {
        await existing.remove();
      }

      await this.queue.add(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_JOB_NAME, jobData, {
        jobId,
      });
    } catch (error) {
      this.logger.error(
        `The archive job of purchase invoice ${invoiceId} could not be enqueued: ${errorOf(error).message}`,
      );
      await this.traceFailure(invoiceId, error);
    }
  }

  private async traceFailure(invoiceId: string, enqueueError: unknown): Promise<void> {
    try {
      await this.createTraceService.main({
        id: uuid(),
        purchaseInvoiceHeaderId: invoiceId,
        eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.ARCHIVE_FAILED,
        accountId: null,
        detail: { kind: 'ENQUEUE', error: errorOf(enqueueError) },
      });
    } catch (error) {
      this.logger.error(
        `The archive failure of purchase invoice ${invoiceId} could not be traced: ${errorOf(error).message}`,
      );
    }
  }
}
