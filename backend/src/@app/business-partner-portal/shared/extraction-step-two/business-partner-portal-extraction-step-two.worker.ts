import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
// Leaf paths, like the other invoice services the identification pipeline reaches: a barrel import
// would close the require cycle documented in shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { uuid, type HandlerMeta } from '@aurorajs.dev/core-back';
import { BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE } from '@config/bullmq/index.js';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { DelayedError, Job, UnrecoverableError } from 'bullmq';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from '../purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.js';
import { BusinessPartnerPortalExtractionStepTwoContextService } from './business-partner-portal-extraction-step-two-context.service.js';
import { BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError } from './business-partner-portal-extraction-step-two-custom-values-rejected.error.js';
import type { BusinessPartnerPortalExtractionStepTwoJobPayload } from './business-partner-portal-extraction-step-two-job.types.js';
import { BusinessPartnerPortalExtractionStepTwoWriterService } from './business-partner-portal-extraction-step-two-writer.service.js';
import { BusinessPartnerPortalExtractionStepTwoService } from './business-partner-portal-extraction-step-two.service.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS,
  type BusinessPartnerPortalExtractionStepTwoAnswer,
  type BusinessPartnerPortalExtractionStepTwoRequest,
  type BusinessPartnerPortalExtractionStepTwoResult,
} from './business-partner-portal-extraction-step-two.types.js';
import { businessPartnerPortalReconcileExtractionStepTwo } from './business-partner-portal-reconcile-extraction-step-two.function.js';

const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STEP = 'EXTRACTION_STEP_TWO';
export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_CUSTOM_VALUES_STEP =
  'EXTRACTION_STEP_TWO_CUSTOM_FIELD_VALUES';
export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_RESUME_STEP = 'EXTRACTION_STEP_TWO_RESUME';

// How long a job waits before it asks the provider again for a batch that was still processing.
const BATCH_POLL_DELAY_MS = 5 * 60 * 1000;

const EMPTY_ANSWER: BusinessPartnerPortalExtractionStepTwoAnswer = { header: [], lines: [] };

const errorOf = (error: unknown): { name: string; message: string } =>
  error instanceof Error
    ? { name: error.name, message: error.message }
    : { name: 'Error', message: String(error) };

/**
 * The step 2 job of an invoice waiting in `EXTENSION_IN_PROGRESS`. On every attempt it rebuilds its
 * context from persisted data, asks the step 2 port for the answer (or collects a pending batch),
 * reconciles it, writes it in one transaction, moves the invoice back to `EXTRACTED` and resumes the
 * identification pipeline from the outcome recorded when it paused.
 *
 * - A batch still processing defers the job (`moveToDelayed` + `DelayedError`): BullMQ records no
 *   failure and the next pass collects with the ref the job kept.
 * - A model failure propagates and BullMQ retries it with exponential backoff. Only the exhausted
 *   attempts, or an unrecoverable error, send the invoice to `EXTENSION_FAILED` (`onWorkerFailed`).
 * - A rejection of the custom values by the value store is not retried and is not a model failure:
 *   it is traced and the invoice goes to `IN_REVIEW`, as step 1 does with the same rejection, and
 *   the pipeline stops there.
 * - An attempt acts only while the invoice is still in `EXTENSION_IN_PROGRESS`: a person may have
 *   moved it meanwhile.
 *
 * `process()` and `onWorkerFailed()` are public so tests call them without a BullMQ worker.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-007
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-017
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-031
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-033
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-028
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-027
 */
@Injectable()
@Processor(BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE)
export class BusinessPartnerPortalExtractionStepTwoWorker extends WorkerHost {
  private readonly logger = new Logger(BusinessPartnerPortalExtractionStepTwoWorker.name);

  constructor(
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly contextService: BusinessPartnerPortalExtractionStepTwoContextService,
    private readonly stepTwo: BusinessPartnerPortalExtractionStepTwoService,
    private readonly writer: BusinessPartnerPortalExtractionStepTwoWriterService,
    private readonly stateMover: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    private readonly identificationService: BusinessPartnerPortalPurchaseInvoiceIdentificationService,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
  ) {
    super();
  }

  async process(
    job: Job<BusinessPartnerPortalExtractionStepTwoJobPayload>,
    token?: string,
  ): Promise<void> {
    const { invoiceId, ref } = job.data;

    if (!(await this.isWaitingForStepTwo(invoiceId))) {
      this.logger.log(`Purchase invoice ${invoiceId} is not waiting for step 2 — skipping.`);
      return;
    }

    // A pending batch is polled before anything else: the context (document download, profile,
    // definitions, per-position reads) is built only when there is an answer to reconcile.
    let answer: BusinessPartnerPortalExtractionStepTwoAnswer;
    let context: Awaited<ReturnType<BusinessPartnerPortalExtractionStepTwoContextService['main']>>;

    if (ref) {
      const collected = await this.collect(job, ref);

      if (collected.status === BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.PENDING) {
        return await this.deferUntilNextPoll(job, token, collected.ref);
      }

      answer = collected.answer;
      context = await this.contextService.main(invoiceId);
    } else {
      context = await this.contextService.main(invoiceId);
      const result = await this.submit(context.request, context.requestedFields.length > 0);

      if (result.status === BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.PENDING) {
        return await this.deferUntilNextPoll(job, token, result.ref);
      }

      answer = result.answer;
    }

    const reconciliation = businessPartnerPortalReconcileExtractionStepTwo({
      requestedFields: context.requestedFields,
      current: context.current,
      snapshot: context.snapshot,
      answer,
      customFields: context.customFields,
    });

    try {
      // The system moves the invoice: automatic mode, so no role is checked and no re-identification
      // is triggered by the move; the pipeline resumes explicitly. The writes run inside the move's
      // transaction: a failure of either rolls both back, so a retry starts from untouched data.
      await this.stateMover.moveTo(invoiceId, STATE.EXTRACTED, undefined, (handlerMeta) =>
        this.writer.main(invoiceId, reconciliation, handlerMeta),
      );
    } catch (error) {
      if (error instanceof BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError) {
        await this.sendToReview(invoiceId, error);
        return;
      }

      throw error;
    }

    try {
      await this.identificationService.resume(invoiceId, reconciliation.entries);
    } catch (error) {
      await this.sendResumeFailureToReview(invoiceId, error);
    }
  }

  /**
   * Fires on every failed attempt. Only an exhausted job, or an unrecoverable error (which BullMQ
   * never retries), records the failure and moves the invoice to `EXTENSION_FAILED`. It runs inside
   * a worker event listener, so a failed write is logged, never thrown.
   */
  @OnWorkerEvent('failed')
  async onWorkerFailed(
    job: Job<BusinessPartnerPortalExtractionStepTwoJobPayload> | undefined,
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
      if (!(await this.isWaitingForStepTwo(invoiceId))) {
        this.logger.log(
          `Purchase invoice ${invoiceId} is no longer waiting for step 2 — not recording the failure.`,
        );
        return;
      }

      await this.recordHandlerError(
        invoiceId,
        BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STEP,
        error,
      );
      await this.stateMover.moveTo(invoiceId, STATE.EXTENSION_FAILED);
    } catch (writeError) {
      this.logger.error(
        `Could not record the step 2 failure of purchase invoice ${invoiceId}: ${errorOf(writeError).message}`,
      );
    }
  }

  // A collect that throws (batch errored, expired or canceled, or an answer the mapper rejects)
  // leaves a ref that can never succeed: it is dropped before rethrowing, so the retry submits again.
  private async collect(
    job: Job<BusinessPartnerPortalExtractionStepTwoJobPayload>,
    ref: string,
  ): Promise<BusinessPartnerPortalExtractionStepTwoResult> {
    try {
      return await this.stepTwo.collect(ref);
    } catch (error) {
      await job.updateData({ invoiceId: job.data.invoiceId });
      throw error;
    }
  }

  private async submit(
    request: BusinessPartnerPortalExtractionStepTwoRequest,
    hasFieldsToRead: boolean,
  ): Promise<BusinessPartnerPortalExtractionStepTwoResult> {
    // With nothing to read there is nothing to ask: the model is never called for an empty list.
    if (!hasFieldsToRead) {
      return {
        status: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.COMPLETED,
        answer: EMPTY_ANSWER,
      };
    }

    return await this.stepTwo.submit(request);
  }

  // The ref is the job's own progress, not invoice context.
  private async deferUntilNextPoll(
    job: Job<BusinessPartnerPortalExtractionStepTwoJobPayload>,
    token: string | undefined,
    ref: string,
  ): Promise<never> {
    await job.updateData({ invoiceId: job.data.invoiceId, ref });
    await job.moveToDelayed(Date.now() + BATCH_POLL_DELAY_MS, token);
    throw new DelayedError();
  }

  // The value store refused the custom values: traced, and the invoice goes to review, as in step 1.
  // EXTENSION_IN_PROGRESS has no edge to IN_REVIEW, so it passes through EXTRACTED by an automatic
  // move, which triggers no identification. The trace commits with that first move: if the move
  // fails the error surfaces and the retry finds the invoice still in EXTENSION_IN_PROGRESS. A
  // failure of the second move is only logged: the invoice is then in EXTRACTED, which no retry
  // handles, so rethrowing would lose the error without helping anyone.
  private async sendToReview(
    invoiceId: string,
    error: BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError,
  ): Promise<void> {
    this.logger.error(
      `Step 2 custom field values of purchase invoice ${invoiceId} were rejected: ${error.reason}`,
    );
    await this.stateMover.moveTo(invoiceId, STATE.EXTRACTED, undefined, (handlerMeta) =>
      this.recordHandlerError(
        invoiceId,
        BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_CUSTOM_VALUES_STEP,
        error,
        handlerMeta,
      ),
    );

    try {
      await this.stateMover.moveTo(invoiceId, STATE.IN_REVIEW);
    } catch (moveError) {
      this.logger.error(
        `Purchase invoice ${invoiceId} is in EXTRACTED and could not be moved to IN_REVIEW: ${errorOf(moveError).message}`,
      );
    }
  }

  // The step 2 data and the move to EXTRACTED are committed, so a retry would skip the invoice and
  // record nothing. The failure is traced with the move to IN_REVIEW (one transaction) and the job
  // completes: a person sees the invoice, and a reprocess from IN_REVIEW re-identifies without the
  // model. A failure of this compensation is logged, as the retry cannot help either.
  private async sendResumeFailureToReview(invoiceId: string, error: unknown): Promise<void> {
    this.logger.error(
      `The pipeline of purchase invoice ${invoiceId} failed after step 2: ${errorOf(error).message}`,
    );

    try {
      await this.stateMover.moveTo(invoiceId, STATE.IN_REVIEW, undefined, (handlerMeta) =>
        this.recordHandlerError(
          invoiceId,
          BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_RESUME_STEP,
          error,
          handlerMeta,
        ),
      );
    } catch (moveError) {
      this.logger.error(
        `Purchase invoice ${invoiceId} could not be moved to IN_REVIEW after its pipeline failed: ${errorOf(moveError).message}`,
      );
    }
  }

  private async isWaitingForStepTwo(invoiceId: string): Promise<boolean> {
    const invoice = await this.findInvoiceService.main(invoiceId, {
      relations: { state: true },
    });

    return invoice?.state?.code === STATE.EXTENSION_IN_PROGRESS;
  }

  private async recordHandlerError(
    invoiceId: string,
    step: string,
    error: unknown,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.createTraceService.main(
      {
        id: uuid(),
        purchaseInvoiceHeaderId: invoiceId,
        eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_HANDLER_ERROR,
        accountId: null,
        detail: { step, error: errorOf(error) },
      },
      handlerMeta,
    );
  }
}
