import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
// Leaf path: the barrel would pull in services that reach this producer.
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { RequestContext, type WrapperType, uuid } from '@aurorajs.dev/core-back';
import { BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE } from '@config/bullmq/index.js';
import { InjectQueue } from '@nestjs/bullmq';
import { Inject, Injectable, Logger, forwardRef } from '@nestjs/common';
import { Queue } from 'bullmq';
import { BusinessPartnerPortalExtractionStepTwoFailureIssuesService } from './business-partner-portal-extraction-step-two-failure-issues.service.js';
import type { BusinessPartnerPortalExtractionStepTwoJobPayload } from './business-partner-portal-extraction-step-two-job.types.js';

export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_JOB_NAME = 'extend';

export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_ENQUEUE_STEP =
  'EXTRACTION_STEP_TWO_ENQUEUE';

const errorOf = (error: unknown): { name: string; message: string } =>
  error instanceof Error
    ? { name: error.name, message: error.message }
    : { name: 'Error', message: String(error) };

/**
 * Enqueues the step 2 job of an invoice that just entered `EXTENDING`. It is called by
 * the state-entered service AFTER the transaction of the move committed, so the job can never see
 * the invoice before the move. The payload is the invoice id and nothing else: the job rebuilds
 * its context from persisted data on every attempt, so a reprocess works after a restart.
 *
 * A failed enqueue is not swallowed in a log line: the invoice would sit in a state with no manual
 * exit. It is traced and moved to `IN_REVIEW` with the issues of a failed step 2 (`EXTENDING_FAILED`, which offers the repeat, plus `DOUBTFUL_DOCUMENT` for an unresolved doubtful invoice).
 * A failed enqueue never throws; only a missing request context does.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-046
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-080
 */
@Injectable()
export class BusinessPartnerPortalExtractionStepTwoProducerService {
  private readonly logger = new Logger(BusinessPartnerPortalExtractionStepTwoProducerService.name);

  constructor(
    @InjectQueue(BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE) private readonly queue: Queue,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
    // mover -> state-entered -> producer -> mover is a real cycle: forwardRef defers the DI lookup and
    // WrapperType stops `design:paramtypes` from reading the class before its module evaluated.
    @Inject(forwardRef(() => BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService))
    private readonly stateMover: WrapperType<BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService>,
    private readonly failureIssues: BusinessPartnerPortalExtractionStepTwoFailureIssuesService,
  ) {}

  async enqueue(invoiceId: string): Promise<void> {
    // Outside the try: a missing context is a wiring bug and must throw, not be logged as a Redis error.
    const jobData = RequestContext.toJobData({
      invoiceId,
    } satisfies BusinessPartnerPortalExtractionStepTwoJobPayload);

    try {
      // The instant in the jobId: a completed job is retained, so a bare invoice id would swallow
      // a later reprocess. BullMQ forbids ':' in custom ids.
      await this.queue.add(BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_JOB_NAME, jobData, {
        jobId: `${invoiceId}-${Date.now()}`,
      });
    } catch (error) {
      this.logger.error(
        `The step 2 job of purchase invoice ${invoiceId} could not be enqueued: ${errorOf(error).message}`,
      );
      await this.failVisibly(invoiceId, error);
    }
  }

  private async failVisibly(invoiceId: string, enqueueError: unknown): Promise<void> {
    try {
      await this.createTraceService.main({
        id: uuid(),
        purchaseInvoiceHeaderId: invoiceId,
        eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_HANDLER_ERROR,
        accountId: null,
        detail: {
          step: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_ENQUEUE_STEP,
          error: errorOf(enqueueError),
        },
      });

      await this.stateMover.moveTo(
        invoiceId,
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE.IN_REVIEW,
        undefined,
        undefined,
        { issueChanges: { add: await this.failureIssues.main(invoiceId) } },
      );
    } catch (error) {
      this.logger.error(
        `Purchase invoice ${invoiceId} could not be moved to IN_REVIEW after its step 2 job failed to enqueue: ${errorOf(error).message}`,
      );
    }
  }
}
