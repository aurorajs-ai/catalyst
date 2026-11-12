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
import { businessPartnerPortalEvaluateReconciliationActions } from './business-partner-portal-evaluate-reconciliation-actions.function.js';
import { BusinessPartnerPortalExtractionStepTwoContextService } from './business-partner-portal-extraction-step-two-context.service.js';
import { BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError } from './business-partner-portal-extraction-step-two-custom-values-rejected.error.js';
import type { BusinessPartnerPortalExtractionStepTwoJobPayload } from './business-partner-portal-extraction-step-two-job.types.js';
import type { BusinessPartnerPortalExtractionStepTwoReconciliation } from './business-partner-portal-extraction-step-two-reconciliation.types.js';
import type {
  BusinessPartnerPortalExtractionStepTwoReadField,
  BusinessPartnerPortalExtractionStepTwoRecord,
} from './business-partner-portal-extraction-step-two-values.types.js';
import {
  BusinessPartnerPortalExtractionStepTwoWriterService,
  type BusinessPartnerPortalExtractionStepTwoRun,
} from './business-partner-portal-extraction-step-two-writer.service.js';
import { BusinessPartnerPortalExtractionStepTwoService } from './business-partner-portal-extraction-step-two.service.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS,
  type BusinessPartnerPortalExtractionStepTwoAnswer,
  type BusinessPartnerPortalExtractionStepTwoReader,
  type BusinessPartnerPortalExtractionStepTwoResult,
} from './business-partner-portal-extraction-step-two.types.js';
import { businessPartnerPortalReconcileExtractionStepTwo } from './business-partner-portal-reconcile-extraction-step-two.function.js';

const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STEP = 'EXTRACTION_STEP_TWO';
export const BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_CUSTOM_VALUES_STEP =
  'EXTRACTION_STEP_TWO_CUSTOM_FIELD_VALUES';

// How long a job waits before it asks the provider again for a batch that was still processing.
const BATCH_POLL_DELAY_MS = 5 * 60 * 1000;

type StepTwoContext = Awaited<
  ReturnType<BusinessPartnerPortalExtractionStepTwoContextService['main']>
>;

interface StepTwoObtained {
  answer: BusinessPartnerPortalExtractionStepTwoAnswer;
  reader: BusinessPartnerPortalExtractionStepTwoReader;
  context: StepTwoContext;
}

const errorOf = (error: unknown): { name: string; message: string } =>
  error instanceof Error
    ? { name: error.name, message: error.message }
    : { name: 'Error', message: String(error) };

/**
 * The step 2 job of an invoice waiting in `EXTENDING`. On every attempt it rebuilds its context from
 * persisted data and decides what to ask: the profile fields no successful run requested yet and,
 * while the invoice's doubt is open, the reconciliation of its figures. It asks the step 2 port
 * (or collects a pending batch) only when there is something to ask, reconciles the profile fields,
 * checks each reconciliation action's arithmetic and, in one transaction, writes the values, the
 * snapshot (with `stepTwo.{readFields, isReconciled}`) and the traces, replaces
 * `stepTwoDiscrepancies` and moves the invoice out of `EXTENDING`: to `IN_REVIEW` holding
 * `DOUBTFUL_DOCUMENT` while the doubt is open (whether or not the reconciliation reconciled), to
 * `EXTRACTED` otherwise, whose entry enqueues the processing job. It sets no other issue: a
 * discrepancy is invoice data the business table reads. With nothing to ask it writes only the move.
 *
 * - A batch still processing defers the job (`moveToDelayed` + `DelayedError`): BullMQ records no
 *   failure and the next pass collects with the ref the job kept.
 * - A model failure propagates and BullMQ retries it with exponential backoff. Only the exhausted
 *   attempts, or an unrecoverable error, send the invoice to `IN_REVIEW` with `EXTENDING_FAILED`
 *   (`onWorkerFailed`); a failed run writes nothing and does not count as the reconciliation.
 * - A rejection of the custom values by the value store is not retried: it is traced and the invoice
 *   goes to `IN_REVIEW` with `EXTENDING_FAILED`.
 * - An attempt acts only while the invoice is still in `EXTENDING`: a person may have moved it
 *   meanwhile.
 *
 * `process()` and `onWorkerFailed()` are public so tests call them without a BullMQ worker.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-017
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-048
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

    const obtained = await this.obtainAnswer(job, token);

    // Nothing was asked and the invoice is already moved.
    if (!obtained) {
      return;
    }

    const { answer, reader, context } = obtained;

    const reconciliation = businessPartnerPortalReconcileExtractionStepTwo({
      requestedFields: context.requestedFields,
      current: context.current,
      snapshot: context.snapshot,
      answer,
      customFields: context.customFields,
    });

    // Only arithmetic the code checked may change a figure; the evidence is for the reviewer.
    const evaluation =
      context.isReconciliationRequested && answer.reconciliation
        ? businessPartnerPortalEvaluateReconciliationActions(
            answer.reconciliation.actions,
            context.snapshot?.header ?? {},
            context.current.header.fixed,
          )
        : null;

    const isReconciled = context.isReconciliationRequested
      ? answer.reconciliation !== null
      : context.snapshot?.stepTwo?.isReconciled === true;

    this.applyToPlan(reconciliation, evaluation?.changes ?? {}, {
      readFields: this.readFieldsAfter(context),
      isReconciled,
    });

    const run: BusinessPartnerPortalExtractionStepTwoRun = {
      reader,
      hasRequestedFields: context.requestedFields.length > 0,
      reconciled:
        evaluation && answer.reconciliation
          ? {
              reconciled: answer.reconciliation.reconciled,
              humanReviewReason: answer.reconciliation.humanReviewReason,
              values: answer.reconciliation.values,
              actions: evaluation.actions,
            }
          : null,
    };

    try {
      // The system moves the invoice: automatic mode, so no role is checked. The writes run inside
      // the move's transaction: a failure of either rolls both back, so a retry starts from
      // untouched data.
      await this.stateMover.moveTo(
        invoiceId,
        context.isDoubtOpen ? STATE.IN_REVIEW : STATE.EXTRACTED,
        undefined,
        (handlerMeta) => this.writer.main(invoiceId, reconciliation, handlerMeta, run),
        {
          ...(context.isDoubtOpen ? { issueChanges: { add: [ISSUE.DOUBTFUL_DOCUMENT] } } : {}),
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

  // A pending batch is polled before anything else: the context (document download, profile,
  // definitions, per-position reads) is built only when there is an answer to reconcile. A pending
  // batch defers the job (it throws); null means there was nothing to ask and the invoice is moved.
  private async obtainAnswer(
    job: Job<BusinessPartnerPortalExtractionStepTwoJobPayload>,
    token: string | undefined,
  ): Promise<StepTwoObtained | null> {
    const { invoiceId, ref } = job.data;

    if (ref) {
      const collected = await this.collect(job, ref);

      if (collected.status === BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.PENDING) {
        return await this.deferUntilNextPoll(job, token, { ...job.data, ref: collected.ref });
      }

      return {
        answer: collected.answer,
        reader: collected.reader,
        context: this.restrictToAsked(job.data, await this.contextService.main(invoiceId)),
      };
    }

    const context = await this.contextService.main(invoiceId);

    // With nothing to ask there is nothing to call: the model is never called for an empty list.
    if (context.requestedFields.length === 0 && !context.isReconciliationRequested) {
      await this.moveWithoutModel(invoiceId, context.isDoubtOpen);
      return null;
    }

    const result = await this.stepTwo.submit(context.request);

    if (result.status === BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.PENDING) {
      return await this.deferUntilNextPoll(job, token, {
        invoiceId,
        ref: result.ref,
        askedFields: context.requestedFields.map(({ scope, origin, code }) => ({
          scope,
          origin,
          code,
        })),
        isReconciliationRequested: context.isReconciliationRequested,
      });
    }

    return { answer: result.answer, reader: result.reader, context };
  }

  // The context is rebuilt after a batch that may have waited up to 24 h: a profile field added
  // meanwhile was never asked, so it is neither reconciled nor recorded as read, and the next return
  // to the flow asks it. A job without the asked fields (submitted before they were stored) keeps
  // the rebuilt context as is.
  private restrictToAsked(
    { askedFields, isReconciliationRequested }: BusinessPartnerPortalExtractionStepTwoJobPayload,
    context: StepTwoContext,
  ): StepTwoContext {
    if (!askedFields) {
      return context;
    }

    const keyOf = ({ scope, origin, code }: BusinessPartnerPortalExtractionStepTwoReadField) =>
      `${scope}:${origin}:${code}`;
    const asked = new Set(askedFields.map(keyOf));

    return {
      ...context,
      requestedFields: context.requestedFields.filter((field) => asked.has(keyOf(field))),
      isReconciliationRequested: isReconciliationRequested === true,
      reconciledFields: isReconciliationRequested === true ? context.reconciledFields : [],
    };
  }

  // Nothing to read and no reconciliation to make: only the move is written. An open doubt still
  // ends in review, so a return to the flow never skips the person who has to accept it.
  private async moveWithoutModel(invoiceId: string, isDoubtOpen: boolean): Promise<void> {
    await this.stateMover.moveTo(
      invoiceId,
      isDoubtOpen ? STATE.IN_REVIEW : STATE.EXTRACTED,
      undefined,
      undefined,
      isDoubtOpen ? { issueChanges: { add: [ISSUE.DOUBTFUL_DOCUMENT] } } : undefined,
    );
  }

  // The fields this run requested, plus what earlier runs requested, plus the profile fields the
  // reconciliation read in their place: none of them is requested again.
  private readFieldsAfter(
    context: StepTwoContext,
  ): BusinessPartnerPortalExtractionStepTwoReadField[] {
    const known = new Map<string, BusinessPartnerPortalExtractionStepTwoReadField>();
    const add = ({ scope, origin, code }: BusinessPartnerPortalExtractionStepTwoReadField) =>
      known.set(`${scope}:${origin}:${code}`, { scope, origin, code });

    (context.snapshot?.stepTwo?.readFields ?? []).forEach(add);
    context.requestedFields.forEach(add);
    context.reconciledFields.forEach(add);

    return [...known.values()];
  }

  // The reconciliation owns the copy of the snapshot: the applied figures and the step 2 record go
  // into it, and the applied figures into the header columns to write, in the same transaction.
  private applyToPlan(
    reconciliation: BusinessPartnerPortalExtractionStepTwoReconciliation,
    changes: Record<string, string | number>,
    stepTwo: BusinessPartnerPortalExtractionStepTwoRecord,
  ): void {
    Object.assign(reconciliation.writes.header.fixed, changes);

    if (reconciliation.snapshot) {
      Object.assign(reconciliation.snapshot.header, changes);
      reconciliation.snapshot.stepTwo = stepTwo;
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

  // The ref and what the batch asked are the job's own progress, not invoice context.
  private async deferUntilNextPoll(
    job: Job<BusinessPartnerPortalExtractionStepTwoJobPayload>,
    token: string | undefined,
    data: BusinessPartnerPortalExtractionStepTwoJobPayload,
  ): Promise<never> {
    await job.updateData(data);
    await job.moveToDelayed(Date.now() + BATCH_POLL_DELAY_MS, token);
    throw new DelayedError();
  }

  // The failure is traced inside the transaction of the move, so a failed move leaves no trace
  // behind and the retry finds the invoice still in EXTENDING.
  private async sendToReview(invoiceId: string, step: string, error: unknown): Promise<void> {
    this.logger.error(
      `Step 2 of purchase invoice ${invoiceId} failed (${step}): ${errorOf(error).message}`,
    );
    await this.stateMover.moveTo(
      invoiceId,
      STATE.IN_REVIEW,
      undefined,
      (handlerMeta) => this.recordHandlerError(invoiceId, step, error, handlerMeta),
      { issueChanges: { add: [ISSUE.EXTENDING_FAILED] } },
    );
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
