import { RequestContext } from '@aurorajs.dev/core-back';
import {
  BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_QUEUE,
} from '@config/bullmq/index.js';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';

import type { BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseJobPayload } from './business-partner-portal-purchase-invoice-header-hold-release.types.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserService } from './business-partner-portal-purchase-invoice-header-hold-releaser.service.js';

/**
 * Fires when the hold days of an invoice pass and releases it in automatic mode. The releaser skips
 * an invoice that is no longer blocked (released by hand meanwhile), so the job is safe to retry and
 * to fire late.
 *
 * `release()` is public so tests call it without a BullMQ worker.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-089
 */
@Injectable()
@Processor(BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_QUEUE, {
  concurrency: BUSINESS_PARTNER_PORTAL_INVOICE_HOLD_RELEASE_CONCURRENCY,
})
export class BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseWorker extends WorkerHost {
  private readonly logger = new Logger(
    BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseWorker.name,
  );

  constructor(
    private readonly releaser: BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserService,
  ) {
    super();
  }

  async process(
    job: Job<BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseJobPayload>,
  ): Promise<void> {
    await RequestContext.runFromJob(job.data, async () => {
      await this.release(job.data.invoiceId);
    });
  }

  async release(invoiceId: string): Promise<void> {
    const { isReleased } = await this.releaser.main({ invoiceId, isAutomatic: true });

    if (!isReleased) {
      this.logger.log(`Purchase invoice ${invoiceId} is no longer blocked — skipping the release.`);
    }
  }
}
