import { RequestContext } from '@aurorajs.dev/core-back';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_QUEUE,
} from '@config/bullmq/index.js';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Job } from 'bullmq';
import type { BusinessPartnerPortalPurchaseInvoiceProcessingJobPayload } from './business-partner-portal-purchase-invoice-processing-job.types.js';
import { BusinessPartnerPortalPurchaseInvoiceProcessingService } from './business-partner-portal-purchase-invoice-processing.service.js';

/**
 * The processing job of an invoice that entered `EXTRACTED`. The logic lives in the processing
 * service; `process()` is public so tests call it without a BullMQ worker.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-053
 */
@Injectable()
@Processor(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_QUEUE, {
  concurrency: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_CONCURRENCY,
})
export class BusinessPartnerPortalPurchaseInvoiceProcessingWorker extends WorkerHost {
  constructor(private readonly processing: BusinessPartnerPortalPurchaseInvoiceProcessingService) {
    super();
  }

  async process(job: Job<BusinessPartnerPortalPurchaseInvoiceProcessingJobPayload>): Promise<void> {
    await RequestContext.runFromJob(job.data, async () => {
      await this.processing.main(job.data.invoiceId);
    });
  }
}
