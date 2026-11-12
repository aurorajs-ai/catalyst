import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
// Leaf paths, like the other invoice services the identification pipeline reaches: a barrel import
// would close the require cycle documented in shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { uuid, type HandlerMeta } from '@aurorajs.dev/core-back';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE,
} from '@config/bullmq/index.js';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { DelayedError, Job, UnrecoverableError } from 'bullmq';
import {
  businessPartnerPortalCheckExtractionStepTwoOperations,
  businessPartnerPortalDropRejectedAnswerValues,
} from './business-partner-portal-check-extraction-step-two-operations.function.js';
import { BusinessPartnerPortalExtractionDoubtReaderService } from './business-partner-portal-extraction-doubt-reader.service.js';
import { BusinessPartnerPortalExtractionStepTwoContextService } from './business-partner-portal-extraction-step-two-context.service.js';
import { BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError } from './business-partner-portal-extraction-step-two-custom-values-rejected.error.js';
import type { BusinessPartnerPortalExtractionStepTwoJobPayload } from './business-partner-portal-extraction-step-two-job.types.js';
import { BusinessPartnerPortalExtractionStepTwoWriterService } from './business-partner-portal-extraction-step-two-writer.service.js';
import { BusinessPartnerPortalExtractionStepTwoService } from './business-partner-portal-extraction-step-two.service.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS,
  type BusinessPartnerPortalExtractionStepTwoAnswer,
  type BusinessPartnerPortalExtractionStepTwoReading,
  type BusinessPartnerPortalExtractionStepTwoRequest,
  type BusinessPartnerPortalExtractionStepTwoResult,
} from './business-partner-portal-extraction-step-two.types.js';
import { businessPartnerPortalReconcileExtractionStepTwo } from './business-partner-portal-reconcile-extraction-step-two.function.js';
import { businessPartnerPortalRecordExtractionStepTwo } from './business-partner-portal-record-extraction-step-two.function.js';

const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STEP = 'EXTRACTION_STEP_TWO';
export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_CUSTOM_VALUES_STEP =
  'EXTRACTION_STEP_TWO_CUSTOM_FIELD_VALUES';

// How long a job waits before it asks the provider again for a batch that was still processing.
const BATCH_POLL_DELAY_MS = 5 * 60 * 1000;

const EMPTY_ANSWER: BusinessPartnerPortalExtractionStepTwoAnswer = { header: [], lines: [] };

const errorOf = (error: unknown): { name: string; message: string } =>
  error instanceof Error
    ? { name: error.name, message: error.message }
    : { name: 'Error', message: String(error) };

/**
 * The step 2 job of an invoice waiting in `EXTENDING`. On every attempt it rebuilds its context from
 * persisted data, makes ONE call to the step 2 port (or collects a pending batch) that reads the
 * profile fields and, for a doubtful invoice, reviews the doubt; checks the arithmetic of the review,
 * reconciles the values through the same rules as the profile ones and, in one transaction, writes
 * them, records the review and the reading in `extractedData`, replaces `stepTwoDiscrepancies` with
 * the discrepant fields and moves the invoice. A doubtful invoice (its document is `DOUBTFUL` and
 * nobody resolved it) always ends in `IN_REVIEW` with `DOUBTFUL_DOCUMENT`, whatever the model
 * concluded; any other one goes to `EXTRACTED`, whose entry enqueues the processing job. It sets no
 * other issue: a discrepancy is invoice data the business table reads.
 *
 * - A batch still processing defers the job (`moveToDelayed` + `DelayedError`): BullMQ records no
 *   failure and the next pass collects with the ref the job kept.
 * - A model failure propagates and BullMQ retries it with exponential backoff. Only the exhausted
 *   attempts, or an unrecoverable error, send the invoice to `IN_REVIEW` with `EXTENDING_FAILED`
 *   (`onWorkerFailed`).
 * - A rejection of the custom values by the value store is not retried: it is traced and the invoice
 *   goes to `IN_REVIEW` with `EXTENDING_FAILED`.
 * - An attempt acts only while the invoice is still in `EXTENDING`: a person may have moved it
 *   meanwhile.
 *
 * `process()` and `onWorkerFailed()` are public so tests call them without a BullMQ worker.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-017
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-069
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-070
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-071
 */
@Injectable()
@Processor(BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE, {
  concurrency: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_CONCURRENCY,
})
export class BusinessPartnerPortalExtractionStepTwoWorker extends WorkerHost {
  private readonly logger = new Logger(BusinessPartnerPortalExtractionStepTwoWorker.name);

  constructor(
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly contextService: BusinessPartnerPortalExtractionStepTwoContextService,
    private readonly stepTwo: BusinessPartnerPortalExtractionStepTwoService,
    private readonly writer: BusinessPartnerPortalExtractionStepTwoWriterService,
    private readonly stateMover: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
    private readonly doubtReader: BusinessPartnerPortalExtractionDoubtReaderService,
  ) {
    super();
  }

  async process(
    job: Job<BusinessPartnerPortalExtractionStepTwoJobPayload>,
    token?: string,
  ): Promise<void> {
    const { invoiceId } = job.data;

    if (!(await this.isWaitingForStepTwo(invoiceId))) {
      this.logger.log(`Purchase invoice ${invoiceId} is not waiting for step 2 — skipping.`);
      return;
    }

    const { answer: profileAnswer, reading, context } = await this.obtainAnswer(job, token);

    // The review is only ever applied when one was asked (BR-BPP-PURCHASE-INVOICE-HEADER-070): the
    // schema allows it on every call, so an unrequested one is dropped before it reaches the
    // reconciliation, the snapshot or the trace.
    if (profileAnswer.review && !context.request.doubtReview) {
      this.logger.warn(
        `The step 2 answer of purchase invoice ${invoiceId} carries a doubt review that was not asked — ignoring it.`,
      );
    }

    const checked =
      profileAnswer.review && context.request.doubtReview
        ? businessPartnerPortalCheckExtractionStepTwoOperations(profileAnswer.review)
        : null;
    // A rejected action leaves its field untouched: the profile answer for the same field is not
    // applied either (BR-BPP-PURCHASE-INVOICE-HEADER-071).
    const answer = checked
      ? businessPartnerPortalDropRejectedAnswerValues(profileAnswer, checked.rejectedFields)
      : profileAnswer;
    const reconciled = businessPartnerPortalReconcileExtractionStepTwo({
      requestedFields: context.requestedFields,
      current: context.current,
      snapshot: context.snapshot,
      answer,
      review: checked?.review.fields ?? null,
      customFields: context.customFields,
    });
    const reconciliation = {
      ...reconciled,
      snapshot: businessPartnerPortalRecordExtractionStepTwo({
        snapshot: reconciled.snapshot,
        review: checked?.review ?? null,
        invalidOperationReasons: checked?.reasons ?? [],
        reading,
        entries: reconciled.entries,
        breakdownEntries: reconciled.breakdownEntries,
      }),
    };
    const record = {
      review: checked
        ? {
            actions: checked.review.actions,
            reconciled: checked.review.reconciled,
            humanReviewReason: checked.review.humanReviewReason,
            rejected: checked.reasons,
          }
        : null,
      isSnapshotChanged: reading !== null,
    };
    const { isDoubtUnresolved } = context;

    try {
      // The system moves the invoice: automatic mode, so no role is checked. The writes run inside
      // the move's transaction: a failure of either rolls both back, so a retry starts from
      // untouched data.
      await this.stateMover.moveTo(
        invoiceId,
        isDoubtUnresolved ? STATE.IN_REVIEW : STATE.EXTRACTED,
        undefined,
        (handlerMeta) => this.writer.main(invoiceId, reconciliation, handlerMeta, record),
        {
          ...(isDoubtUnresolved ? { issueChanges: { add: [ISSUE.DOUBTFUL_DOCUMENT] } } : {}),
          invoiceChanges: {
            stepTwoDiscrepancies: reconciliation.entries
              .filter(({ isDiscrepant }) => isDiscrepant)
              .map(({ scope, origin, code, positionId }) => ({ scope, origin, code, positionId })),
          },
        },
      );
    } catch (error) {
      if (error instanceof BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError) {
        await this.sendToReview(
          invoiceId,
          BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_CUSTOM_VALUES_STEP,
          error,
        );
        return;
      }

      throw error;
    }
  }

  /**
   * Fires on every failed attempt. Only an exhausted job, or an unrecoverable error (which BullMQ
   * never retries), records the failure and moves the invoice to review. It runs inside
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

      await this.sendToReview(invoiceId, BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STEP, error);
    } catch (writeError) {
      this.logger.error(
        `Could not record the step 2 failure of purchase invoice ${invoiceId}: ${errorOf(writeError).message}`,
      );
    }
  }

  /**
   * Obtains the step 2 answer of the invoice: collects a pending batch (the context is built only
   * once there is an answer to reconcile) or builds the context and submits; a batch still
   * processing defers the job instead. An answer without the doubt review that was asked is
   * malformed: the ref is dropped (a collected batch that ended can never succeed) and the attempt
   * fails, so the retry submits a new request (BR-BPP-PURCHASE-INVOICE-HEADER-070) and no invoice
   * is moved to review with its doubt silently unreviewed.
   */
  private async obtainAnswer(
    job: Job<BusinessPartnerPortalExtractionStepTwoJobPayload>,
    token: string | undefined,
  ): Promise<{
    answer: BusinessPartnerPortalExtractionStepTwoAnswer;
    reading: BusinessPartnerPortalExtractionStepTwoReading | null;
    context: Awaited<ReturnType<BusinessPartnerPortalExtractionStepTwoContextService['main']>>;
  }> {
    const { invoiceId, ref } = job.data;
    let obtained: Pick<
      Extract<
        BusinessPartnerPortalExtractionStepTwoResult,
        { status: typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.COMPLETED }
      >,
      'answer' | 'reading'
    >;
    let context: Awaited<ReturnType<BusinessPartnerPortalExtractionStepTwoContextService['main']>>;

    if (ref) {
      const collected = await this.collect(job, ref);

      if (collected.status === BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.PENDING) {
        return await this.deferUntilNextPoll(job, token, collected.ref);
      }

      obtained = collected;
      context = await this.contextService.main(invoiceId);
    } else {
      context = await this.contextService.main(invoiceId);
      const result = await this.submit(context);

      if (result.status === BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.PENDING) {
        return await this.deferUntilNextPoll(job, token, result.ref);
      }

      obtained = result;
    }

    if (context.request.doubtReview && !obtained.answer.review) {
      if (ref) {
        await job.updateData({ invoiceId });
      }
      throw new Error('The step 2 answer carries no doubt review although one was asked.');
    }

    return { answer: obtained.answer, reading: obtained.reading ?? null, context };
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

  private async submit({
    request,
    requestedFields,
  }: {
    request: BusinessPartnerPortalExtractionStepTwoRequest;
    requestedFields: readonly unknown[];
  }): Promise<BusinessPartnerPortalExtractionStepTwoResult> {
    // With nothing to read and no doubt to review there is nothing to ask: the model is never
    // called for an empty list.
    if (requestedFields.length === 0 && !request.doubtReview) {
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

  // The failure is traced inside the transaction of the move, so a failed move leaves no trace
  // behind and the retry finds the invoice still in EXTENDING. A doubtful invoice nobody resolved
  // keeps `DOUBTFUL_DOCUMENT` next to `EXTENDING_FAILED`, so its review can still be accepted
  // (BR-BPP-PURCHASE-INVOICE-HEADER-070).
  private async sendToReview(invoiceId: string, step: string, error: unknown): Promise<void> {
    this.logger.error(
      `Step 2 of purchase invoice ${invoiceId} failed (${step}): ${errorOf(error).message}`,
    );
    const issues = (await this.isDoubtUnresolved(invoiceId))
      ? [ISSUE.EXTENDING_FAILED, ISSUE.DOUBTFUL_DOCUMENT]
      : [ISSUE.EXTENDING_FAILED];

    await this.stateMover.moveTo(
      invoiceId,
      STATE.IN_REVIEW,
      undefined,
      (handlerMeta) => this.recordHandlerError(invoiceId, step, error, handlerMeta),
      { issueChanges: { add: issues } },
    );
  }

  private async isDoubtUnresolved(invoiceId: string): Promise<boolean> {
    const { isDoubtful } = await this.doubtReader.main(invoiceId);
    const invoice = await this.findInvoiceService.main(invoiceId);

    return isDoubtful && !invoice.isDoubtResolved;
  }

  private async isWaitingForStepTwo(invoiceId: string): Promise<boolean> {
    const invoice = await this.findInvoiceService.main(invoiceId, {
      relations: { state: true },
    });

    return invoice?.state?.code === STATE.EXTENDING;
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
