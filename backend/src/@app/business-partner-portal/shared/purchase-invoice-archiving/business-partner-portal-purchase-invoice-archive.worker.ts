import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
// Leaf paths, like the other invoice services the pipeline reaches: a barrel import would close the
// require cycle documented in shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { businessPartnerPortalApplyPurchaseInvoiceIssueChanges } from '@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-apply-purchase-invoice-issue-changes.function.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalNoticeNotificationService } from '@app/business-partner-portal/shared/services/business-partner-portal-notice-notification.service.js';
import {
  DRIZZLE_CONNECTION,
  HandlerMeta,
  RequestContext,
  uuid,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER,
  BusinessPartnerPortalPurchaseInvoiceArchiveError,
  type IBusinessPartnerPortalPurchaseInvoiceArchiver,
} from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE,
} from '@config/bullmq/index.js';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Job, UnrecoverableError } from 'bullmq';
import type { BusinessPartnerPortalPurchaseInvoiceArchiveJobPayload } from './business-partner-portal-purchase-invoice-archive-job.types.js';
import { BusinessPartnerPortalPurchaseInvoiceArchiveNoticeGuardService } from './business-partner-portal-purchase-invoice-archive-notice-guard.service.js';
import { BusinessPartnerPortalPurchaseInvoiceArchivePayloadService } from './business-partner-portal-purchase-invoice-archive-payload.service.js';
import { BusinessPartnerPortalPurchaseInvoiceArchiveUnrecoverableError } from './business-partner-portal-purchase-invoice-archive-unrecoverable.error.js';

const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

const errorOf = (error: unknown): { name: string; message: string } =>
  error instanceof Error
    ? { name: error.name, message: error.message }
    : { name: 'Error', message: String(error) };

/**
 * The archive job of an invoice the ERP confirmed. On every attempt it checks the stored state,
 * rebuilds the payload from persisted data, calls the archive port once and, on confirmation, writes
 * the `ARCHIVED` trace inside the transaction that moves the invoice to `ARCHIVED`.
 *
 * - An attempt acts only while the invoice is still in the `SENT` category: a repeated job, or a
 *   person who moved the invoice meanwhile, archives nothing.
 * - A configuration failure of the port (incomplete configuration, rejected credentials, host key
 *   that does not match) sends the incomplete-legal-entity-configuration notice, at most once per
 *   legal entity and day, and fails the job at once (`UnrecoverableError`); a
 *   connection or upload failure, or any unexpected error such as a database failure after a
 *   confirmed upload, is rethrown as it is and BullMQ retries it with exponential backoff. A retry
 *   after a confirmed upload is safe: the path is deterministic, so the same file overwrites itself.
 * - Only the exhausted attempts, or an unrecoverable error, write the `ARCHIVE_FAILED` trace and
 *   set the `ARCHIVE_FAILED` issue in one transaction (`onWorkerFailed`), and only while the invoice
 *   is still in the `SENT` category. The invoice STAYS in the sent state, and nothing is ever
 *   deleted: neither the stored file nor the invoice rows. A later success clears the issue.
 *
 * `process()` and `onWorkerFailed()` are public so tests call them without a BullMQ worker.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-058
 */
@Injectable()
@Processor(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE, {
  concurrency: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_CONCURRENCY,
})
export class BusinessPartnerPortalPurchaseInvoiceArchiveWorker extends WorkerHost {
  private readonly logger = new Logger(BusinessPartnerPortalPurchaseInvoiceArchiveWorker.name);

  constructor(
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly payloadService: BusinessPartnerPortalPurchaseInvoiceArchivePayloadService,
    @Inject(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER)
    private readonly archiver: IBusinessPartnerPortalPurchaseInvoiceArchiver,
    private readonly stateMover: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    private readonly updateInvoiceService: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
    @Inject(DRIZZLE_CONNECTION) private readonly db: DrizzleDatabaseLike,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
    private readonly noticeService: BusinessPartnerPortalNoticeNotificationService,
    private readonly noticeGuard: BusinessPartnerPortalPurchaseInvoiceArchiveNoticeGuardService,
  ) {
    super();
  }

  async process(job: Job<BusinessPartnerPortalPurchaseInvoiceArchiveJobPayload>): Promise<void> {
    await RequestContext.runFromJob(job.data, async () => {
      const { invoiceId } = job.data;
      const invoice = await this.readInvoice(invoiceId);

      if (!invoice || !this.isSent(invoice)) {
        this.logger.log(`Purchase invoice ${invoiceId} is not in the sent state — skipping.`);
        return;
      }

      const payload = await this.payloadService.main(invoice);

      let acknowledgement: Awaited<ReturnType<typeof this.archiver.archive>>;
      try {
        acknowledgement = await this.archiver.archive(payload);
      } catch (error) {
        if (
          error instanceof BusinessPartnerPortalPurchaseInvoiceArchiveError &&
          error.isConfigurationError
        ) {
          await this.noticeIncompleteConfiguration(invoice);
          throw new BusinessPartnerPortalPurchaseInvoiceArchiveUnrecoverableError(error);
        }

        throw error;
      }

      // The trace is written inside the move's transaction: a failure of either rolls the move back
      // too, so a retry starts from a sent invoice and uploads the same path again. A success after
      // earlier failures clears `ARCHIVE_FAILED` in the same move.
      await this.stateMover.moveTo(
        invoiceId,
        STATE.ARCHIVED,
        undefined,
        (handlerMeta) =>
          this.createTraceService.main(
            {
              id: uuid(),
              purchaseInvoiceHeaderId: invoiceId,
              eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.ARCHIVED,
              accountId: null,
              detail: { remotePath: acknowledgement.remotePath },
            },
            handlerMeta,
          ),
        { issueChanges: { remove: [ISSUE.ARCHIVE_FAILED] } },
      );
    });
  }

  /**
   * Fires on every failed attempt. Only an exhausted job, or an unrecoverable error (which BullMQ
   * never retries), records the failure. It runs inside a worker event listener, so a failed write is
   * logged, never thrown.
   */
  @OnWorkerEvent('failed')
  async onWorkerFailed(
    job: Job<BusinessPartnerPortalPurchaseInvoiceArchiveJobPayload> | undefined,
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
        const invoice = await this.readInvoice(invoiceId);

        if (!invoice || !this.isSent(invoice)) {
          this.logger.log(
            `Purchase invoice ${invoiceId} is no longer in the sent state — not recording the failure.`,
          );
          return;
        }

        // The trace and the issue commit together; the invoice stays in the sent state.
        await this.db.transaction(async (tx) => {
          const txHandlerMeta: HandlerMeta = { repositoryOptions: { transaction: tx } };

          await this.createTraceService.main(
            {
              id: uuid(),
              purchaseInvoiceHeaderId: invoiceId,
              eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.ARCHIVE_FAILED,
              accountId: null,
              detail: this.failureDetail(error),
            },
            txHandlerMeta,
          );
          await this.updateInvoiceService.main(
            {
              id: invoiceId,
              issues: businessPartnerPortalApplyPurchaseInvoiceIssueChanges(invoice.issues, [
                { set: [ISSUE.ARCHIVE_FAILED], clear: [] },
              ]),
            },
            undefined,
            txHandlerMeta,
          );
        });
      });
    } catch (writeError) {
      this.logger.error(
        `Could not record the archive failure of purchase invoice ${invoiceId}: ${errorOf(writeError).message}`,
      );
    }
  }

  // An error that is not a port failure is `DATA` when it is unrecoverable (the invoice lacks what the
  // archive path needs), and counts as transport-like otherwise (a database or storage failure): a
  // later attempt can succeed, and the trace says so.
  private failureDetail(error: Error) {
    const failure =
      error instanceof BusinessPartnerPortalPurchaseInvoiceArchiveUnrecoverableError
        ? error.failure
        : error;

    if (failure instanceof BusinessPartnerPortalPurchaseInvoiceArchiveError) {
      return {
        kind: failure.isConfigurationError ? 'CONFIGURATION' : 'TRANSPORT',
        code: failure.code,
        error: errorOf(failure),
      };
    }

    return {
      kind: failure instanceof UnrecoverableError ? 'DATA' : 'TRANSPORT',
      error: errorOf(failure),
    };
  }

  private async noticeIncompleteConfiguration(
    invoice: NonNullable<Awaited<ReturnType<typeof this.readInvoice>>>,
  ): Promise<void> {
    if (!invoice.legalEntityId) return;

    // Every invoice of the legal entity fails the same way: one notice per entity and day is enough.
    if (!(await this.noticeGuard.tryAcquire(invoice.legalEntityId))) return;

    try {
      await this.noticeService.notify({
        legalEntityId: invoice.legalEntityId,
        noticeType: 'INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
        invoice: {
          id: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
          supplierLegalName: invoice.supplierLegalName ?? null,
          supplierTin: invoice.supplierTin ?? null,
          invoiceDate: invoice.invoiceDate ?? null,
          totalAmount: Number(invoice.totalAmount),
          currencyCode: invoice.currencyCode ?? null,
        },
      });
    } catch (error) {
      // The notice did not go out: give the day back so the next failure tries again.
      await this.noticeGuard.release(invoice.legalEntityId);
      // A notice that cannot be sent must not hide the configuration failure that raised it.
      this.logger.error(
        `The incomplete-configuration notice of purchase invoice ${invoice.id} could not be sent: ${errorOf(error).message}`,
      );
    }
  }

  private async readInvoice(invoiceId: string) {
    return await this.findInvoiceService.main(invoiceId, {
      relations: {
        state: { relations: { category: true } },
        businessPartner: true,
        legalEntity: true,
        paymentMethod: true,
      },
    });
  }

  private isSent(invoice: NonNullable<Awaited<ReturnType<typeof this.readInvoice>>>): boolean {
    return (
      invoice.state?.category?.code ===
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY.SENT
    );
  }
}
