// Leaf paths, like the other invoice services the flow reaches: a barrel import would close the
// require cycle documented in shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { businessPartnerPortalApplyPurchaseInvoiceIssueChanges } from '@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-apply-purchase-invoice-issue-changes.function.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE as STATE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { Injectable } from '@nestjs/common';
import { BusinessPartnerPortalExtractionDoubtReaderService } from '../extraction-step-two/business-partner-portal-extraction-doubt-reader.service.js';
import { BusinessPartnerPortalRequiredExtractionFieldsService } from '../extraction-step-two/business-partner-portal-required-extraction-fields.service.js';
import { BusinessPartnerPortalPurchaseInvoiceDuplicateService } from '../purchase-invoice-identification/business-partner-portal-purchase-invoice-duplicate.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService } from '../purchase-invoice-identification/business-partner-portal-purchase-invoice-identification-verdict.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from '../purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN } from '../purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.types.js';
import { BusinessPartnerPortalPurchaseInvoiceTaxValidationService } from '../purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.js';

/**
 * The only step that moves an invoice on the result of the checks. It claims the invoice
 * (`EXTRACTED` to `PROCESSING`, only if the row, locked in the transaction of the move, is still in
 * `EXTRACTED`), runs every check on the current data and then decides the exit:
 *
 * - a doubtful invoice nobody resolved (its document is `DOUBTFUL`, `isDoubtResolved` is false) goes
 *   to `IN_REVIEW` with `DOUBTFUL_DOCUMENT` before any check, however it entered `EXTRACTED`;
 * - any issue other than `RULE_REVIEW` (the ones the checks found and the ones a person owns):
 *   `IN_REVIEW`, with the issues written in the move, and the business table is NOT evaluated;
 * - otherwise `RULE_REVIEW` is cleared and the business table runs last. Its actions move the
 *   invoice (`REVIEW`, `HOLD`, `APPROVE`); an invoice no rule moves stays in `PROCESSING`, and the
 *   timeout sweep makes it visible.
 *
 * Order: identification, required fields, verdict, duplicates, taxes. A check that throws leaves
 * the invoice in `PROCESSING` for the sweep; the job is not retried.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-053
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-049
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-052
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-080
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceProcessingService {
  constructor(
    private readonly stateMover: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly updateInvoiceService: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
    private readonly identificationService: BusinessPartnerPortalPurchaseInvoiceIdentificationService,
    private readonly requiredFieldsService: BusinessPartnerPortalRequiredExtractionFieldsService,
    private readonly verdictService: BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService,
    private readonly duplicateService: BusinessPartnerPortalPurchaseInvoiceDuplicateService,
    private readonly taxValidationService: BusinessPartnerPortalPurchaseInvoiceTaxValidationService,
    private readonly rulesEvaluationService: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService,
    private readonly doubtReader: BusinessPartnerPortalExtractionDoubtReaderService,
  ) {}

  async main(invoiceId: string): Promise<void> {
    const claimed = await this.stateMover.moveToIfIn(invoiceId, STATE.EXTRACTED, STATE.PROCESSING);

    if (!claimed) return;

    // A doubtful invoice nobody resolved never reaches the checks or the business table, also when
    // a person moved it to `EXTRACTED` by hand: it goes back to review with its doubt.
    const { isDoubtful } = await this.doubtReader.main(invoiceId);
    const { isDoubtResolved } = await this.findInvoiceService.main(invoiceId);

    if (isDoubtful && !isDoubtResolved) {
      await this.stateMover.moveTo(invoiceId, STATE.IN_REVIEW, undefined, undefined, {
        issueChanges: { add: [ISSUE.DOUBTFUL_DOCUMENT] },
      });
      return;
    }

    const outcome = await this.identificationService.main(
      invoiceId,
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN.RE_IDENTIFICATION,
    );
    const changes = [
      await this.requiredFieldsService.main(invoiceId),
      await this.verdictService.main(outcome),
      await this.duplicateService.main(invoiceId),
      await this.taxValidationService.main(invoiceId),
    ];

    const { issues: current } = await this.findInvoiceService.main(invoiceId);
    const issues = businessPartnerPortalApplyPurchaseInvoiceIssueChanges(current, changes);

    if (issues.some((issue) => issue !== ISSUE.RULE_REVIEW)) {
      await this.stateMover.moveTo(invoiceId, STATE.IN_REVIEW, undefined, undefined, {
        invoiceChanges: { issues },
      });
      return;
    }

    if (current.length !== 0) {
      await this.updateInvoiceService.main({ id: invoiceId, issues: [] });
    }

    await this.rulesEvaluationService.main({ invoiceId });
  }
}
