import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
// Leaf paths, like the other invoice services the pipeline reaches: a barrel import would close the
// require cycle documented in shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { RequestContext, uuid } from '@aurorajs.dev/core-back';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENDER,
  BusinessPartnerPortalPurchaseInvoiceSendError,
  type IBusinessPartnerPortalPurchaseInvoiceSender,
} from '@bridges/business-partner-portal/purchase-invoice-sending/index.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE,
} from '@config/bullmq/index.js';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Job, UnrecoverableError } from 'bullmq';
import type { BusinessPartnerPortalPurchaseInvoiceSendJobPayload } from './business-partner-portal-purchase-invoice-send-job.types.js';
import { BusinessPartnerPortalPurchaseInvoiceSendPayloadService } from './business-partner-portal-purchase-invoice-send-payload.service.js';
import { BusinessPartnerPortalPurchaseInvoiceSendUnrecoverableError } from './business-partner-portal-purchase-invoice-send-unrecoverable.error.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENT_EVENT,
  type BusinessPartnerPortalPurchaseInvoiceSentEvent,
} from './business-partner-portal-purchase-invoice-sent.event.js';

const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

const errorOf = (error: unknown): { name: string; message: string } =>
  error instanceof Error
    ? { name: error.name, message: error.message }
    : { name: 'Error', message: String(error) };

/**
 * The send job of an invoice that entered a `READY_TO_SEND` category state (`APPROVED`). On every
 * attempt it checks the stored state, rebuilds the snapshot from persisted data, calls the send port
 * once and, on confirmation, writes the acknowledgement in `externalId` and the `SENT_TO_ERP` trace
 * inside the transaction that moves the invoice to `SENT`; after it commits it emits the sent event.
 *
 * - An attempt acts only while the invoice is still in a `READY_TO_SEND` category: a repeated job, or
 *   a person who moved the invoice meanwhile, sends nothing.
 * - A non-retryable failure (the port's `isRetryable` is false) is rethrown as an `UnrecoverableError`;
 *   a retryable one, or any unexpected error such as a database failure after a confirmed call, is
 *   rethrown as it is and BullMQ retries it with exponential backoff. A retry after a confirmed call
 *   is safe because the target system answers a repeat with the same id.
 * - Only the exhausted attempts, or an unrecoverable error, move the invoice to `ERROR` adding
 *   `SEND_ERP_ERROR`, with the `SEND_FAILED` trace (`onWorkerFailed`), and only while it is still ready.
 *
 * `process()` and `onWorkerFailed()` are public so tests call them without a BullMQ worker.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-050
 */
@Injectable()
@Processor(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE, {
  concurrency: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_CONCURRENCY,
})
export class BusinessPartnerPortalPurchaseInvoiceSendWorker extends WorkerHost {
  private readonly logger = new Logger(BusinessPartnerPortalPurchaseInvoiceSendWorker.name);

  constructor(
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly updateInvoiceService: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
    private readonly payloadService: BusinessPartnerPortalPurchaseInvoiceSendPayloadService,
    @Inject(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENDER)
    private readonly sender: IBusinessPartnerPortalPurchaseInvoiceSender,
    private readonly stateMover: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
    private readonly eventEmitter: EventEmitter2,
  ) {
    super();
  }

  async process(job: Job<BusinessPartnerPortalPurchaseInvoiceSendJobPayload>): Promise<void> {
    await RequestContext.runFromJob(job.data, async () => {
      const { invoiceId } = job.data;
      const invoice = await this.readInvoice(invoiceId);

      if (!this.isReady(invoice)) {
        this.logger.log(`Purchase invoice ${invoiceId} is not ready to send — skipping.`);
        return;
      }

      const acknowledgement = await this.sendOnce(invoiceId);

      // The writes run inside the move's transaction: a failure of either rolls the move back too, so
      // a retry starts from a ready invoice.
      await this.stateMover.moveTo(invoiceId, STATE.SENT, undefined, async (handlerMeta) => {
        await this.updateInvoiceService.main(
          { id: invoiceId, externalId: acknowledgement.externalId },
          undefined,
          handlerMeta,
        );
        await this.createTraceService.main(
          {
            id: uuid(),
            purchaseInvoiceHeaderId: invoiceId,
            eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.SENT_TO_ERP,
            accountId: null,
            detail: {
              externalId: acknowledgement.externalId,
              ...(acknowledgement.messages?.length ? { messages: acknowledgement.messages } : {}),
            },
          },
          handlerMeta,
        );
      });

      this.eventEmitter.emit(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENT_EVENT, {
        invoiceId,
        legalEntityId: invoice?.legalEntityId ?? null,
        externalId: acknowledgement.externalId,
      } satisfies BusinessPartnerPortalPurchaseInvoiceSentEvent);
    });
  }

  /**
   * Fires on every failed attempt. Only an exhausted job, or an unrecoverable error (which BullMQ
   * never retries), records the failure and moves the invoice to `ERROR`. It runs inside a
   * worker event listener, so a failed write is logged, never thrown.
   */
  @OnWorkerEvent('failed')
  async onWorkerFailed(
    job: Job<BusinessPartnerPortalPurchaseInvoiceSendJobPayload> | undefined,
    error: Error,
  ): Promise<void> {
    const invoiceId = job?.data?.invoiceId;

    if (!job || !invoiceId) {
      this.logger.error(`onWorkerFailed: job has no invoice id. error=${error.message}`);
      return;
    }

    const exhausted =
      error instanceof UnrecoverableError || job.attemptsMade >= (job.opts?.attempts ?? 1);

    if (!exhausted) {
      return;
    }

    try {
      // The failed hook runs outside any context: restore the job's, as process() does.
      await RequestContext.runFromJob(job.data, async () => {
        if (!this.isReady(await this.readInvoice(invoiceId))) {
          this.logger.log(
            `Purchase invoice ${invoiceId} is no longer ready to send — not recording the failure.`,
          );
          return;
        }

        await this.stateMover.moveTo(
          invoiceId,
          STATE.ERROR,
          undefined,
          (handlerMeta) =>
            this.createTraceService.main(
              {
                id: uuid(),
                purchaseInvoiceHeaderId: invoiceId,
                eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.SEND_FAILED,
                accountId: null,
                detail: this.failureDetail(error),
              },
              handlerMeta,
            ),
          { issueChanges: { add: [ISSUE.SEND_ERP_ERROR] } },
        );
      });
    } catch (writeError) {
      this.logger.error(
        `Could not record the send failure of purchase invoice ${invoiceId}: ${errorOf(writeError).message}`,
      );
    }
  }

  private async sendOnce(invoiceId: string) {
    try {
      return await this.sender.send(await this.payloadService.main(invoiceId));
    } catch (error) {
      if (error instanceof BusinessPartnerPortalPurchaseInvoiceSendError && !error.isRetryable) {
        throw new BusinessPartnerPortalPurchaseInvoiceSendUnrecoverableError(error);
      }

      throw error;
    }
  }

  // An error that is not a send failure (a database failure, for one) counts as transport-like: a
  // later attempt can succeed, and the trace says so.
  private failureDetail(error: Error) {
    const failure =
      error instanceof BusinessPartnerPortalPurchaseInvoiceSendUnrecoverableError
        ? error.failure
        : error;
    const isSendFailure = failure instanceof BusinessPartnerPortalPurchaseInvoiceSendError;

    return {
      kind: isSendFailure ? failure.kind : 'TRANSPORT',
      ...(isSendFailure && failure.httpStatus !== undefined
        ? { httpStatus: failure.httpStatus }
        : {}),
      ...(isSendFailure && failure.messages.length > 0 ? { messages: failure.messages } : {}),
      error: errorOf(failure),
    };
  }

  private async readInvoice(invoiceId: string) {
    return await this.findInvoiceService.main(invoiceId, {
      relations: { state: { relations: { category: true } } },
    });
  }

  private isReady(invoice: Awaited<ReturnType<typeof this.readInvoice>> | undefined): boolean {
    return (
      invoice?.state?.category?.code ===
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY.READY_TO_SEND
    );
  }
}
