import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
// Leaf path: the barrel would pull in services that reach this producer.
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { RequestContext, type WrapperType, uuid } from '@aurorajs.dev/core-back';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE } from '@config/bullmq/index.js';
import { InjectQueue } from '@nestjs/bullmq';
import { Inject, Injectable, Logger, forwardRef } from '@nestjs/common';
import { Queue } from 'bullmq';
import type { BusinessPartnerPortalPurchaseInvoiceSendJobPayload } from './business-partner-portal-purchase-invoice-send-job.types.js';

export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_JOB_NAME = 'send';

const FINISHED_JOB_STATES: readonly string[] = ['completed', 'failed'];

const errorOf = (error: unknown): { name: string; message: string } =>
  error instanceof Error
    ? { name: error.name, message: error.message }
    : { name: 'Error', message: String(error) };

/**
 * Enqueues the send job of an invoice that just entered a state of category `READY_TO_SEND`. It is
 * called by the state-entered service AFTER the transaction of the move committed, so the job can
 * never see the invoice before the move.
 *
 * At most one live job exists per invoice: the job id is `send-<invoiceId>` (BullMQ forbids ':'), and
 * adding a job whose id already exists is a no-op while that job is waiting, delayed or active. A
 * job with that id that already completed or failed belongs to an earlier entry that ended, so it is
 * removed first: otherwise BullMQ would swallow the new entry (a reprocess that reaches `APPROVED` again).
 *
 * A failed enqueue is not swallowed in a log line: the invoice would sit in the ready state with
 * nothing moving it. It is traced and moved to `ERROR` adding `SEND_ERP_ERROR`, which is visible and
 * offers the reprocess. A failed enqueue never throws; only a missing request context does.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-050
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceSendProducerService {
  private readonly logger = new Logger(
    BusinessPartnerPortalPurchaseInvoiceSendProducerService.name,
  );

  constructor(
    @InjectQueue(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE) private readonly queue: Queue,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
    // mover -> state-entered -> producer -> mover is a real cycle: forwardRef defers the DI lookup and
    // WrapperType stops `design:paramtypes` from reading the class before its module evaluated.
    @Inject(forwardRef(() => BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService))
    private readonly stateMover: WrapperType<BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService>,
  ) {}

  async enqueue(invoiceId: string): Promise<void> {
    const jobId = `send-${invoiceId}`;
    // Outside the try: a missing context is a wiring bug and must throw, not be logged as a Redis error.
    const jobData = RequestContext.toJobData({
      invoiceId,
    } satisfies BusinessPartnerPortalPurchaseInvoiceSendJobPayload);

    try {
      const existing = await this.queue.getJob(jobId);

      if (existing && FINISHED_JOB_STATES.includes(await existing.getState())) {
        await existing.remove();
      }

      await this.queue.add(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_JOB_NAME, jobData, {
        jobId,
      });
    } catch (error) {
      this.logger.error(
        `The send job of purchase invoice ${invoiceId} could not be enqueued: ${errorOf(error).message}`,
      );
      await this.failVisibly(invoiceId, error);
    }
  }

  private async failVisibly(invoiceId: string, enqueueError: unknown): Promise<void> {
    try {
      await this.stateMover.moveTo(
        invoiceId,
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE.ERROR,
        undefined,
        (handlerMeta) =>
          this.createTraceService.main(
            {
              id: uuid(),
              purchaseInvoiceHeaderId: invoiceId,
              eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.SEND_FAILED,
              accountId: null,
              detail: { kind: 'ENQUEUE', error: errorOf(enqueueError) },
            },
            handlerMeta,
          ),
        { issueChanges: { add: [ISSUE.SEND_ERP_ERROR] } },
      );
    } catch (error) {
      this.logger.error(
        `Purchase invoice ${invoiceId} could not be moved to ERROR after its send job failed to enqueue: ${errorOf(error).message}`,
      );
    }
  }
}
