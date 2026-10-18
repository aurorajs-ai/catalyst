// Leaf import, not the header `shared` barrel: that barrel re-exports the edition service, which
// injects this service, so a barrel import leaves this class undefined in the edition service's
// constructor at boot (measured with the app.e2e probe).
import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Injectable } from '@nestjs/common';
import { BusinessPartnerPortalPurchaseInvoiceTaxValidationService } from '../purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.js';
import { BusinessPartnerPortalPurchaseInvoiceDuplicateService } from './business-partner-portal-purchase-invoice-duplicate.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService } from './business-partner-portal-purchase-invoice-identification-resolve.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService } from './business-partner-portal-purchase-invoice-identification-verdict.service.js';
import type { BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin } from './business-partner-portal-purchase-invoice-identification.types.js';

/**
 * The identification pipeline: resolve, the supplier-identification rules, the business rules,
 * verdict, the duplicate check, then the tax validation. The outcome of the first is the whole
 * input of the verdict. The identification table goes first and commits before the business table
 * starts, so an `ASSOCIATE_TO_SUPPLIER` action (CIF equivalence) is seen by the business rules and
 * by the verdict: it neither blocks the invoice for lack of a supplier nor warns of a CIF mismatch
 * the rule explained. The order between the two tables is fixed here, not by rule priority. A
 * business `DELETE` ends the pipeline: the invoice is gone. It reads data already stored, so
 * running it again never calls the OCR provider nor an AI. The last three only apply to an invoice
 * still in `EXTRACTED`: each one checks it, so an invoice an action or an earlier step moved is
 * left alone.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-024
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceIdentificationService {
  constructor(
    private readonly resolveService: BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService,
    private readonly rulesEvaluationService: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService,
    private readonly verdictService: BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService,
    private readonly duplicateService: BusinessPartnerPortalPurchaseInvoiceDuplicateService,
    private readonly taxValidationService: BusinessPartnerPortalPurchaseInvoiceTaxValidationService,
  ) {}

  async main(
    invoiceId: string,
    origin: BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin,
    /** The user who triggered the run, recorded in the rules trace; a system run passes none. */
    account?: AuthenticatedAccount | null,
  ): Promise<{ isDeleted: boolean }> {
    const outcome = await this.resolveService.main({ invoiceId, origin });
    // Only the account travels: the pipeline steps run without a caller transaction.
    const evaluation = {
      invoiceId,
      ...(account ? { handlerMeta: { currentAccount: account } } : {}),
    };
    const { isSupplierAssociated } = await this.rulesEvaluationService.identifySupplier(evaluation);
    const { isDeleted } = await this.rulesEvaluationService.main(evaluation);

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
}
