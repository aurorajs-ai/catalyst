import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
// Leaf paths, like the other invoice services the identification pipeline reaches: a barrel import
// would close the require cycle documented in shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import {
  REQUEST_CONTEXT_JOB_KEY,
  RequestContext,
  uuid,
  type HandlerMeta,
} from '@aurorajs.dev/core-back';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_CONCURRENCY,
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_QUEUE,
} from '@config/bullmq/index.js';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { DelayedError, Job, UnrecoverableError } from 'bullmq';
import { businessPartnerPortalRoundAmount as round } from '../purchase-invoice-tax-validation/business-partner-portal-round-amount.function.js';
import {
  businessPartnerPortalCheckExtractionStepTwoOperations,
  businessPartnerPortalDropRejectedAnswerValues,
} from './business-partner-portal-check-extraction-step-two-operations.function.js';
import { businessPartnerPortalToAskedExtractionField } from './business-partner-portal-decide-extraction-step-two.function.js';
import { BUSINESS_PARTNER_PORTAL_TAX_BREAKDOWN_REMOVAL_REJECTION_CAUSE } from './business-partner-portal-extraction-doubt.types.js';
import { BusinessPartnerPortalExtractionStepTwoContextService } from './business-partner-portal-extraction-step-two-context.service.js';
import { BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError } from './business-partner-portal-extraction-step-two-custom-values-rejected.error.js';
import { BusinessPartnerPortalExtractionStepTwoFailureIssuesService } from './business-partner-portal-extraction-step-two-failure-issues.service.js';
import type { BusinessPartnerPortalExtractionStepTwoJobData } from './business-partner-portal-extraction-step-two-job.types.js';
import type {
  BusinessPartnerPortalExtractionStepTwoLineTaxWrite,
  BusinessPartnerPortalExtractionStepTwoTaxBreakdownRemoval,
} from './business-partner-portal-extraction-step-two-line-tax.types.js';
import type { BusinessPartnerPortalExtractionStepTwoAskedField } from './business-partner-portal-extraction-step-two-values.types.js';
import { BusinessPartnerPortalExtractionStepTwoWriterService } from './business-partner-portal-extraction-step-two-writer.service.js';
import { BusinessPartnerPortalExtractionStepTwoService } from './business-partner-portal-extraction-step-two.service.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS,
  type BusinessPartnerPortalExtractionStepTwoAnswer,
  type BusinessPartnerPortalExtractionStepTwoReading,
  type BusinessPartnerPortalExtractionStepTwoRequest,
  type BusinessPartnerPortalExtractionStepTwoResult,
} from './business-partner-portal-extraction-step-two.types.js';
import { businessPartnerPortalIsDoubtResolved } from './business-partner-portal-is-doubt-resolved.function.js';
import { businessPartnerPortalMergeExtractionStepTwoDiscrepancies } from './business-partner-portal-merge-extraction-step-two-discrepancies.function.js';
import { businessPartnerPortalReconcileExtractionStepTwo } from './business-partner-portal-reconcile-extraction-step-two.function.js';
import { businessPartnerPortalRecordExtractionStepTwo } from './business-partner-portal-record-extraction-step-two.function.js';
import {
  businessPartnerPortalSettleLineTaxAmounts,
  type BusinessPartnerPortalLineTaxAmountOnlyChange,
} from './business-partner-portal-settle-line-tax-amounts.function.js';
import {
  businessPartnerPortalValidateLineTaxCorrections,
  type BusinessPartnerPortalValidateLineTaxCorrectionsResult,
} from './business-partner-portal-validate-line-tax-corrections.function.js';
import {
  businessPartnerPortalValidateTaxBreakdownRemovals,
  type BusinessPartnerPortalValidateTaxBreakdownRemovalsResult,
} from './business-partner-portal-validate-tax-breakdown-removals.function.js';

const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

type StepTwoContext = Awaited<
  ReturnType<BusinessPartnerPortalExtractionStepTwoContextService['main']>
>;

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
 * them, records the review and the reading in `extractedData`, merges the discrepant fields it read
 * into `stepTwoDiscrepancies` (the entries of the fields it did not read stay) and moves the invoice. A doubtful invoice (its document is `DOUBTFUL` and
 * nobody resolved it) ends in `IN_REVIEW` with `DOUBTFUL_DOCUMENT` unless the review resolves the
 * doubt: every reason answered, every line tax correction proposed applied (the code validates the
 * set against the supplier catalog and the printed summary, all or nothing), no operation rejected,
 * `reconciled` and a located supplier. Then the same move writes `isDoubtResolved` and goes to
 * `EXTRACTED`, as does any non-doubtful invoice; its entry enqueues the processing job. It sets no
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
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-081
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-076
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-080
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-086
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
    private readonly failureIssues: BusinessPartnerPortalExtractionStepTwoFailureIssuesService,
  ) {
    super();
  }

  async process(
    job: Job<BusinessPartnerPortalExtractionStepTwoJobData>,
    token?: string,
  ): Promise<void> {
    await RequestContext.runFromJob(job.data, async () => {
      const { invoiceId } = job.data;

      if (!(await this.isWaitingForStepTwo(invoiceId))) {
        this.logger.log(`Purchase invoice ${invoiceId} is not waiting for step 2 — skipping.`);
        return;
      }

      const {
        answer: profileAnswer,
        reading,
        context,
        asked,
      } = await this.obtainAnswer(job, token);

      const { reconciliation, record, isDoubtResolved } = this.outcomeOfAnswer({
        invoiceId,
        answer: profileAnswer,
        reading,
        context,
        asked,
      });
      const isInReview = context.isDoubtUnresolved && !isDoubtResolved;

      try {
        // The system moves the invoice: automatic mode, so no role is checked. The writes run inside
        // the move's transaction: a failure of either rolls both back, so a retry starts from
        // untouched data.
        await this.stateMover.moveTo(
          invoiceId,
          isInReview ? STATE.IN_REVIEW : STATE.EXTRACTED,
          undefined,
          (handlerMeta) => this.writer.main(invoiceId, reconciliation, handlerMeta, record),
          {
            ...(isInReview ? { issueChanges: { add: [ISSUE.DOUBTFUL_DOCUMENT] } } : {}),
            invoiceChanges: {
              ...(isDoubtResolved ? { isDoubtResolved: true } : {}),
              stepTwoDiscrepancies: businessPartnerPortalMergeExtractionStepTwoDiscrepancies({
                previous: context.stepTwoDiscrepancies,
                entries: reconciliation.entries,
              }),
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
    });
  }

  /**
   * The outcome of a step 2 answer, before anything is written: drops the review when none was
   * asked, checks the arithmetic of the one that was, drops the profile values of the rejected
   * fields, reconciles, and builds the snapshot and the trace record. Writes nothing.
   */
  private outcomeOfAnswer({
    invoiceId,
    answer: profileAnswer,
    reading,
    context,
    asked,
  }: {
    invoiceId: string;
    answer: BusinessPartnerPortalExtractionStepTwoAnswer;
    reading: BusinessPartnerPortalExtractionStepTwoReading | null;
    context: StepTwoContext;
    asked: BusinessPartnerPortalExtractionStepTwoAskedField[];
  }) {
    // The review is only ever applied when one was asked (BR-BPP-PURCHASE-INVOICE-HEADER-080). A
    // profile-only call uses a schema without `review`, so one that still arrives is a malformed
    // answer: it is dropped before it reaches the reconciliation, the snapshot or the trace.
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
    // applied either (BR-BPP-PURCHASE-INVOICE-HEADER-081).
    const answer = checked
      ? businessPartnerPortalDropRejectedAnswerValues(profileAnswer, checked.rejectedFields)
      : profileAnswer;
    const validated = checked ? this.validateLineTax(context, checked.review) : null;
    const reconciled = businessPartnerPortalReconcileExtractionStepTwo({
      requestedFields: context.requestedFields,
      current: context.current,
      snapshot: context.snapshot,
      answer,
      review: checked?.review.fields ?? null,
      customFields: context.customFields,
    });
    // After the reconciliation, while the rows are still numbered 1..N (BR-BPP-PURCHASE-INVOICE-HEADER-086).
    const removal = checked
      ? this.validateTaxBreakdownRemoval(context, checked.review, reconciled)
      : null;
    // A field read can replace a line total too: the tax amounts follow it (BR-BPP-SUPPLIER-DOCUMENT-042).
    const { lineTax, amountOnly } = businessPartnerPortalSettleLineTaxAmounts({
      lineTax: validated,
      positionWrites: reconciled.writes.positions,
      positions: context.positionTaxes.map(({ positionId, taxes }) => ({
        positionNumber: context.current.positions.find(({ id }) => id === positionId)!
          .positionNumber,
        taxRate: taxes[0]?.percentage ?? null,
      })),
    });
    // An ENCRYPTED field is never asked of a model, so it is settled by any answer: otherwise every
    // reprocess would run step 2 for it again.
    const settledFields = context.requestedFields
      .filter(({ valueType }) => valueType === 'ENCRYPTED')
      .map(businessPartnerPortalToAskedExtractionField);
    const reconciliation = {
      ...reconciled,
      snapshot: businessPartnerPortalRecordExtractionStepTwo({
        snapshot: reconciled.snapshot,
        review: checked?.review ?? null,
        invalidOperationReasons: checked?.reasons ?? [],
        askedReasons: context.request.doubtReview?.reasons ?? [],
        lineTax,
        taxBreakdownRemoval: removal,
        taxAmountChanges: amountOnly,
        askedFields: asked,
        settledFields,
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
            reasonAnswers: checked.review.reasonAnswers,
            lineTaxCorrections: checked.review.lineTaxCorrections,
            removedTaxBreakdowns: checked.review.removedTaxBreakdowns,
            rejected: checked.reasons,
          }
        : null,
      isSnapshotChanged: reading !== null || settledFields.length > 0,
      lineTaxWrites: [
        ...(lineTax?.isApplied ? this.lineTaxWritesOf(context, lineTax) : []),
        ...this.amountOnlyWritesOf(context, amountOnly),
      ],
      taxBreakdownRemovals: removal?.isApplied
        ? this.taxBreakdownRemovalsOf(context, checked!.review.removedTaxBreakdowns, removal)
        : [],
    };
    const isDoubtResolved = businessPartnerPortalIsDoubtResolved({
      askedReasonCount: context.request.doubtReview?.reasons.length ?? 0,
      review: checked?.review ?? null,
      invalidOperationCount: checked?.reasons.length ?? 0,
      lineTax: validated,
      taxBreakdownRemoval: removal,
      hasCatalog: context.lineTax?.catalog != null,
    });

    return { reconciliation, record, isDoubtResolved };
  }

  /**
   * The verdict on the line tax corrections of a review (all or nothing); null when the context
   * carries no line tax data, which only happens without a doubt review.
   */
  private validateLineTax(
    context: StepTwoContext,
    review: {
      lineTaxCorrections: Parameters<
        typeof businessPartnerPortalValidateLineTaxCorrections
      >[0]['corrections'];
    },
  ): BusinessPartnerPortalValidateLineTaxCorrectionsResult | null {
    const { lineTax, snapshot } = context;

    if (!lineTax) return null;

    return businessPartnerPortalValidateLineTaxCorrections({
      corrections: review.lineTaxCorrections,
      catalog: lineTax.catalog,
      printed: lineTax.printed,
      tolerances: lineTax.tolerances,
      positions: context.current.positions.map(({ positionNumber, fixed }) => {
        const stepOne = snapshot?.positions.find(
          ({ position }) => position.positionNumber === positionNumber,
        );
        const stepOneTotal = stepOne?.position.positionTotal;

        return {
          positionNumber,
          positionTotal: Number(fixed.positionTotal),
          // Read once by the context for the request: the rate the position stores now.
          taxRate:
            context.request.positions.find((entry) => entry.positionNumber === positionNumber)
              ?.taxRate ?? null,
          stepOnePositionTotal: typeof stepOneTotal === 'number' ? stepOneTotal : null,
          stepOneTaxRate: stepOne?.taxes?.[0]?.percentage ?? null,
        };
      }),
    });
  }

  /**
   * The verdict on the tax breakdown rows the review proposed to remove (all or nothing); null when
   * it proposed none. The rows are compared with the values the review leaves in them, and a row
   * differing from what step 1 read, or that step 1 never read, is a human correction. A person
   * who added or deleted rows leaves the numbering of the model out of step with the stored rows,
   * so the whole set is rejected as a human correction.
   *
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-086
   */
  private validateTaxBreakdownRemoval(
    context: StepTwoContext,
    review: { removedTaxBreakdowns: { breakdownNumber: number; evidence: string }[] },
    reconciled: ReturnType<typeof businessPartnerPortalReconcileExtractionStepTwo>,
  ): BusinessPartnerPortalValidateTaxBreakdownRemovalsResult | null {
    const { lineTax, snapshot, current } = context;

    if (review.removedTaxBreakdowns.length === 0 || !lineTax) return null;

    // The model numbers the rows as step 1 read them; the stored rows are numbered by rowId.
    if (current.taxBreakdowns.length !== (snapshot?.taxBreakdowns?.length ?? 0)) {
      return {
        isApplied: false,
        cause: BUSINESS_PARTNER_PORTAL_TAX_BREAKDOWN_REMOVAL_REJECTION_CAUSE.HUMAN_CORRECTION,
        detail: `The invoice has ${current.taxBreakdowns.length} tax breakdown rows and step 1 read ${snapshot?.taxBreakdowns?.length ?? 0}: a person added or deleted rows.`,
      };
    }

    const header = { ...current.header.fixed, ...reconciled.writes.header.fixed };
    const toNumber = (value: unknown): number | null =>
      value === null || value === undefined ? null : Number(value);

    return businessPartnerPortalValidateTaxBreakdownRemovals({
      removals: review.removedTaxBreakdowns,
      breakdowns: current.taxBreakdowns.map(({ id, breakdownNumber, fixed }) => {
        const written =
          reconciled.writes.taxBreakdowns.find(({ breakdownId }) => breakdownId === id)?.fixed ??
          {};
        const stepOne = snapshot?.taxBreakdowns?.[breakdownNumber - 1];

        return {
          breakdownNumber,
          base: toNumber(written.base ?? fixed.base),
          amount: toNumber(written.amount ?? fixed.amount),
          // A row with no step 1 counterpart was added by a person.
          isHumanCorrected:
            stepOne === undefined ||
            ['percentage', 'base', 'amount'].some((code) => {
              const stored = toNumber(fixed[code]);
              const read = toNumber(stepOne[code]);

              return stored === null || read === null
                ? stored !== read
                : round(stored, 4) !== round(read, 4);
            }),
        };
      }),
      subtotal: Number(header.subtotal),
      total: Number(header.totalAmount),
      tolerance: lineTax.tolerances.totalAmountTolerance,
    });
  }

  /** What the writer needs for each accepted row: its id and the values it had, for the trace. */
  private taxBreakdownRemovalsOf(
    context: StepTwoContext,
    removed: readonly { breakdownNumber: number; evidence: string }[],
    removal: Extract<BusinessPartnerPortalValidateTaxBreakdownRemovalsResult, { isApplied: true }>,
  ): BusinessPartnerPortalExtractionStepTwoTaxBreakdownRemoval[] {
    return removal.breakdownNumbers.map((breakdownNumber) => {
      const row = context.current.taxBreakdowns.find(
        (candidate) => candidate.breakdownNumber === breakdownNumber,
      )!;

      return {
        breakdownId: row.id,
        breakdownNumber,
        evidence: removed.find((entry) => entry.breakdownNumber === breakdownNumber)!.evidence,
        values: row.fixed,
      };
    });
  }

  /** What the writer needs for each position an applied set changes: its id and its tax rows. */
  private lineTaxWritesOf(
    context: StepTwoContext,
    lineTax: Extract<BusinessPartnerPortalValidateLineTaxCorrectionsResult, { isApplied: true }>,
  ): BusinessPartnerPortalExtractionStepTwoLineTaxWrite[] {
    return lineTax.positions.map(({ positionNumber, tax, columns, taxAmount }) => {
      const position = context.current.positions.find(
        (candidate) => candidate.positionNumber === positionNumber,
      )!;

      return {
        positionId: position.id,
        positionNumber,
        tax,
        columns,
        taxAmount,
        taxRowIds: (
          context.lineTax?.positionTaxes.find(({ positionId }) => positionId === position.id)
            ?.taxes ?? []
        ).map(({ id }) => id),
      };
    });
  }

  /** The writes that only refresh the tax row amount of a position whose total the field read replaced. */
  private amountOnlyWritesOf(
    context: StepTwoContext,
    amountOnly: BusinessPartnerPortalLineTaxAmountOnlyChange[],
  ): BusinessPartnerPortalExtractionStepTwoLineTaxWrite[] {
    return amountOnly.map(({ positionNumber, taxAmount }) => {
      const position = context.current.positions.find(
        (candidate) => candidate.positionNumber === positionNumber,
      )!;

      return {
        positionId: position.id,
        positionNumber,
        tax: null,
        columns: null,
        taxAmount,
        taxRowIds: (
          context.positionTaxes.find(({ positionId }) => positionId === position.id)?.taxes ?? []
        ).map(({ id }) => id),
      };
    });
  }

  /**
   * Fires on every failed attempt. Only an exhausted job, or an unrecoverable error (which BullMQ
   * never retries), records the failure and moves the invoice to review. It runs inside
   * a worker event listener, so a failed write is logged, never thrown.
   */
  @OnWorkerEvent('failed')
  async onWorkerFailed(
    job: Job<BusinessPartnerPortalExtractionStepTwoJobData> | undefined,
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
        if (!(await this.isWaitingForStepTwo(invoiceId))) {
          this.logger.log(
            `Purchase invoice ${invoiceId} is no longer waiting for step 2 — not recording the failure.`,
          );
          return;
        }

        await this.sendToReview(invoiceId, BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STEP, error);
      });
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
   * fails, so the retry submits a new request (BR-BPP-PURCHASE-INVOICE-HEADER-080) and no invoice
   * is moved to review with its doubt silently unreviewed.
   *
   * `asked` is what the run really asked: the requested fields of the context at submit time, and
   * what it records. A batch carries it in the job data, because the context rebuilt at collect time
   * reflects the profile as it is then, which a field added while the batch waited would make look
   * asked. At collect time only the fields the batch asked (by scope, origin and code) are reconciled.
   */
  private async obtainAnswer(
    job: Job<BusinessPartnerPortalExtractionStepTwoJobData>,
    token: string | undefined,
  ): Promise<{
    answer: BusinessPartnerPortalExtractionStepTwoAnswer;
    reading: BusinessPartnerPortalExtractionStepTwoReading | null;
    context: StepTwoContext;
    asked: BusinessPartnerPortalExtractionStepTwoAskedField[];
  }> {
    const { invoiceId, ref } = job.data;
    let obtained: Pick<
      Extract<
        BusinessPartnerPortalExtractionStepTwoResult,
        { status: typeof BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.COMPLETED }
      >,
      'answer' | 'reading'
    >;
    let context: StepTwoContext;
    let asked: BusinessPartnerPortalExtractionStepTwoAskedField[];

    if (ref) {
      asked = job.data.asked;
      const collected = await this.collect(job, ref);

      if (collected.status === BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.PENDING) {
        return await this.deferUntilNextPoll(job, token, collected.ref, asked);
      }

      obtained = collected;
      context = this.onlyAsked(await this.contextService.main(invoiceId), asked);
    } else {
      context = await this.contextService.main(invoiceId);
      asked = context.requestedFields.map(businessPartnerPortalToAskedExtractionField);
      const result = await this.submit(context);

      if (result.status === BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.PENDING) {
        return await this.deferUntilNextPoll(job, token, result.ref, asked);
      }

      obtained = result;
    }

    if (context.request.doubtReview && !obtained.answer.review) {
      if (ref) {
        await job.updateData({
          invoiceId,
          [REQUEST_CONTEXT_JOB_KEY]: job.data[REQUEST_CONTEXT_JOB_KEY],
        });
      }
      throw new Error('The step 2 answer carries no doubt review although one was asked.');
    }

    return { answer: obtained.answer, reading: obtained.reading ?? null, context, asked };
  }

  // The context rebuilt when a batch is collected may list fields the batch never asked (added to
  // the profile while it waited): only the fields the batch asked were answered, so only those are
  // reconciled and traced. Identity is scope, origin and code, not the whole request: a field the
  // batch asked whose context changed meanwhile is still reconciled (the current profile governs
  // what can be written) and is recorded with the request the batch made, so the next return to the
  // flow asks the changed one.
  private onlyAsked(
    context: StepTwoContext,
    asked: readonly BusinessPartnerPortalExtractionStepTwoAskedField[],
  ): StepTwoContext {
    const identity = ({ scope, origin, code }: BusinessPartnerPortalExtractionStepTwoAskedField) =>
      `${scope}:${origin}:${code}`;
    const askedFields = new Set(asked.map(identity));
    const requestedFields = context.requestedFields.filter((field) =>
      askedFields.has(identity(field)),
    );

    return { ...context, requestedFields, request: { ...context.request, requestedFields } };
  }

  // A collect that throws (batch errored, expired or canceled, or an answer the mapper rejects)
  // leaves a ref that can never succeed: it is dropped before rethrowing, so the retry submits again.
  private async collect(
    job: Job<BusinessPartnerPortalExtractionStepTwoJobData>,
    ref: string,
  ): Promise<BusinessPartnerPortalExtractionStepTwoResult> {
    try {
      return await this.stepTwo.collect(ref);
    } catch (error) {
      await job.updateData({
        invoiceId: job.data.invoiceId,
        [REQUEST_CONTEXT_JOB_KEY]: job.data[REQUEST_CONTEXT_JOB_KEY],
      });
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

  // The ref and what was asked are the job's own progress, not invoice context.
  private async deferUntilNextPoll(
    job: Job<BusinessPartnerPortalExtractionStepTwoJobData>,
    token: string | undefined,
    ref: string,
    asked: BusinessPartnerPortalExtractionStepTwoAskedField[],
  ): Promise<never> {
    await job.updateData({
      invoiceId: job.data.invoiceId,
      ref,
      asked,
      [REQUEST_CONTEXT_JOB_KEY]: job.data[REQUEST_CONTEXT_JOB_KEY],
    });
    await job.moveToDelayed(Date.now() + BATCH_POLL_DELAY_MS, token);
    throw new DelayedError();
  }

  // The failure is traced inside the transaction of the move, so a failed move leaves no trace
  // behind and the retry finds the invoice still in EXTENDING. A doubtful invoice nobody resolved
  // keeps `DOUBTFUL_DOCUMENT` next to `EXTENDING_FAILED`, so its review can still be accepted
  // (BR-BPP-PURCHASE-INVOICE-HEADER-080).
  private async sendToReview(invoiceId: string, step: string, error: unknown): Promise<void> {
    this.logger.error(
      `Step 2 of purchase invoice ${invoiceId} failed (${step}): ${errorOf(error).message}`,
    );
    await this.stateMover.moveTo(
      invoiceId,
      STATE.IN_REVIEW,
      undefined,
      (handlerMeta) => this.recordHandlerError(invoiceId, step, error, handlerMeta),
      { issueChanges: { add: await this.failureIssues.main(invoiceId) } },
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
