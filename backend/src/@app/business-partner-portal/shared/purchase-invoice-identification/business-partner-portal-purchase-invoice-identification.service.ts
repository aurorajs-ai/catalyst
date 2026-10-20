import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
// Leaf import, not the header `shared` barrel: that barrel re-exports the edition service, which
// injects this service, so a barrel import leaves this class undefined in the edition service's
// constructor at boot (measured with the app.e2e probe).
import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.js';
// Leaf paths: a barrel import would close the require cycle documented in
// shared/purchase-invoice-extraction/index.ts.
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalGetPurchaseInvoiceTracesService } from '@app/business-partner-portal/purchase-invoice-trace/application/get/business-partner-portal-get-purchase-invoice-traces.service.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { uuid } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { BusinessPartnerPortalExtractionStepTwoDecisionService } from '../extraction-step-two/business-partner-portal-extraction-step-two-decision.service.js';
import type { BusinessPartnerPortalExtractionStepTwoFieldRead } from '../extraction-step-two/business-partner-portal-extraction-step-two-reconciliation.types.js';
import { BusinessPartnerPortalRequiredExtractionFieldsService } from '../extraction-step-two/business-partner-portal-required-extraction-fields.service.js';
import { BusinessPartnerPortalPurchaseInvoiceTaxValidationService } from '../purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.js';
import { BusinessPartnerPortalPurchaseInvoiceDuplicateService } from './business-partner-portal-purchase-invoice-duplicate.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService } from './business-partner-portal-purchase-invoice-identification-resolve.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService } from './business-partner-portal-purchase-invoice-identification-verdict.service.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN,
  type BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin,
  type BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome,
} from './business-partner-portal-purchase-invoice-identification.types.js';

/** What the first half recorded so `resume` can finish the pipeline without repeating it. */
interface RecordedStepTwoRequest {
  outcome: BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome;
  isSupplierAssociated: boolean;
}

/**
 * The identification pipeline, in two halves.
 *
 * The first half is resolve, the supplier-identification rules and, on the first pass only, the
 * step 2 decision. When step 2 is needed it PAUSES: one transaction writes the
 * `EXTRACTION_STEP_TWO_REQUESTED` trace (the resolve outcome, whether a rule associated the
 * supplier, and the reasons) and moves the invoice `EXTRACTED` to `EXTENSION_IN_PROGRESS`, whose
 * entry enqueues the step 2 job. Resolve cannot be repeated without losing input (it overwrites the
 * CIFs it read when it copies the masters), so the trace is what the second half resumes from.
 *
 * The second half (`resume`) is the required-fields check, the business rules, the verdict, the
 * duplicate check and the tax validation. Every pass runs the first half and, unless it paused,
 * the second half in the same call; the step 2 job runs only the second half. The required check
 * sits on every pass and can stop the pipeline in `IN_REVIEW`. The identification table commits
 * before the business table starts, so an `ASSOCIATE_TO_SUPPLIER` action (CIF equivalence) is seen
 * by the business rules and by the verdict. The order between the two tables is fixed here, not by
 * rule priority. A business `DELETE` ends the pipeline: the invoice is gone. It reads data already
 * stored, so running it again never calls the OCR provider, and only the first pass and the manual
 * reprocess ever reach the model. The last three steps only apply to an invoice still in
 * `EXTRACTED`: each one checks it, so an invoice an action or an earlier step moved is left alone.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-032
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-007
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-031
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceIdentificationService {
  constructor(
    private readonly resolveService: BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService,
    private readonly rulesEvaluationService: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService,
    private readonly verdictService: BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService,
    private readonly duplicateService: BusinessPartnerPortalPurchaseInvoiceDuplicateService,
    private readonly taxValidationService: BusinessPartnerPortalPurchaseInvoiceTaxValidationService,
    private readonly stepTwoDecisionService: BusinessPartnerPortalExtractionStepTwoDecisionService,
    private readonly requiredFieldsService: BusinessPartnerPortalRequiredExtractionFieldsService,
    private readonly stateMover: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
    private readonly getTracesService: BusinessPartnerPortalGetPurchaseInvoiceTracesService,
  ) {}

  /**
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-026
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-031
   */
  async main(
    invoiceId: string,
    origin: BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin,
    /** The user who triggered the run, recorded in the rules trace; a system run passes none. */
    account?: AuthenticatedAccount | null,
  ): Promise<{ isDeleted: boolean }> {
    const outcome = await this.resolveService.main({ invoiceId, origin });
    const { isSupplierAssociated } = await this.rulesEvaluationService.identifySupplier(
      this.evaluationOf(invoiceId, account),
    );

    if (origin === BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN.IDENTIFICATION) {
      const { decision } = await this.stepTwoDecisionService.main(invoiceId);

      if (decision.isNeeded) {
        await this.pauseForStepTwo(invoiceId, {
          outcome,
          isSupplierAssociated,
          reasons: decision.reasons,
        });

        return { isDeleted: false };
      }
    }

    return await this.runSecondHalf(invoiceId, { outcome, isSupplierAssociated }, account);
  }

  /**
   * Finishes a paused first pass from the outcome it recorded: no second resolve and no second
   * identification evaluation. A missing or unreadable trace fails visibly instead of resolving
   * again, which would lose the mismatch the first resolve saw. `stepTwoFieldReads` are the reads
   * of the step 2 run that is resuming: they reach the business evaluation of this call and of no
   * other, which is how a discrepancy counts only once.
   *
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-031
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-033
   */
  async resume(
    invoiceId: string,
    stepTwoFieldReads: readonly BusinessPartnerPortalExtractionStepTwoFieldRead[],
    account?: AuthenticatedAccount | null,
  ): Promise<{ isDeleted: boolean }> {
    return await this.runSecondHalf(
      invoiceId,
      await this.readRecordedRequest(invoiceId),
      account,
      stepTwoFieldReads,
    );
  }

  private async pauseForStepTwo(
    invoiceId: string,
    detail: RecordedStepTwoRequest & { reasons: unknown },
  ): Promise<void> {
    await this.stateMover.moveTo(
      invoiceId,
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE.EXTENSION_IN_PROGRESS,
      undefined,
      async (transactionMeta) => {
        await this.createTraceService.main(
          {
            id: uuid(),
            purchaseInvoiceHeaderId: invoiceId,
            eventType:
              BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_STEP_TWO_REQUESTED,
            accountId: null,
            detail,
          },
          transactionMeta,
        );
      },
    );
  }

  /**
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-031
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-033
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-029
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-032
   */
  private async runSecondHalf(
    invoiceId: string,
    { outcome, isSupplierAssociated }: RecordedStepTwoRequest,
    account?: AuthenticatedAccount | null,
    stepTwoFieldReads?: readonly BusinessPartnerPortalExtractionStepTwoFieldRead[],
  ): Promise<{ isDeleted: boolean }> {
    const { isMissing } = await this.requiredFieldsService.main(invoiceId);

    if (isMissing) {
      return { isDeleted: false };
    }

    const { isDeleted } = await this.rulesEvaluationService.main({
      ...this.evaluationOf(invoiceId, account),
      ...(stepTwoFieldReads && { stepTwoFieldReads }),
    });

    if (isDeleted) return { isDeleted };

    await this.verdictService.main(
      isSupplierAssociated
        ? { ...outcome, supplier: { status: 'ASSIGNED_BY_RULE', tinMismatch: null } }
        : outcome,
    );
    await this.duplicateService.main(invoiceId);
    await this.taxValidationService.main(invoiceId);

    return { isDeleted };
  }

  // Only the account travels: the pipeline steps run without a caller transaction.
  private evaluationOf(invoiceId: string, account?: AuthenticatedAccount | null) {
    return {
      invoiceId,
      ...(account ? { handlerMeta: { currentAccount: account } } : {}),
    };
  }

  private async readRecordedRequest(invoiceId: string): Promise<RecordedStepTwoRequest> {
    const [trace] = await this.getTracesService.main(
      {
        where: {
          purchaseInvoiceHeaderId: { eq: invoiceId },
          eventType: {
            eq: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_STEP_TWO_REQUESTED,
          },
        },
        order: [{ field: 'rowId', dir: 'desc' }],
        limit: 1,
      },
      undefined,
      undefined,
    );

    if (!trace) {
      throw new Error(
        `Purchase invoice ${invoiceId} has no EXTRACTION_STEP_TWO_REQUESTED trace to resume from.`,
      );
    }

    if (!isRecordedRequest(trace.detail)) {
      throw new Error(
        `The EXTRACTION_STEP_TWO_REQUESTED trace of purchase invoice ${invoiceId} does not hold the recorded outcome in its expected shape.`,
      );
    }

    return {
      outcome: trace.detail.outcome,
      isSupplierAssociated: trace.detail.isSupplierAssociated,
    };
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// The outcome is written by this service and read back from jsonb: its parts are checked, never cast.
function isOutcome(
  value: unknown,
): value is BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome {
  return (
    isRecord(value) &&
    typeof value.invoiceId === 'string' &&
    (value.legalEntityId === null || typeof value.legalEntityId === 'string') &&
    isRecord(value.supplier) &&
    typeof value.supplier.status === 'string' &&
    isRecord(value.legalEntity) &&
    typeof value.legalEntity.status === 'string'
  );
}

function isRecordedRequest(value: unknown): value is RecordedStepTwoRequest {
  return (
    isRecord(value) && isOutcome(value.outcome) && typeof value.isSupplierAssociated === 'boolean'
  );
}
