// Leaf import, not the header `shared` barrel: that barrel re-exports the edition service, which
// injects this service, so a barrel import leaves this class undefined in the edition service's
// constructor at boot (measured with the app.e2e probe).
import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Injectable } from '@nestjs/common';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService } from './business-partner-portal-purchase-invoice-identification-resolve.service.js';
import type {
  BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin,
  BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome,
} from './business-partner-portal-purchase-invoice-identification.types.js';

/**
 * The identification of an invoice: resolve, then the supplier-identification rules table. It runs
 * at two points, `RECEIVED` (origin `IDENTIFICATION`, only so the step 2 decision reads the profile
 * of the identified supplier) and every `PROCESSING` (origin `RE_IDENTIFICATION`). It sets no issue
 * and moves nothing: it returns the outcome, in memory, for the verdict of `PROCESSING`. It reads
 * stored data only, so it never calls the OCR provider nor a model, and it reads no trace.
 *
 * A supplier a rule associated counts as resolved with no CIF mismatch (`ASSIGNED_BY_RULE`).
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-040
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceIdentificationService {
  constructor(
    private readonly resolveService: BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService,
    private readonly rulesEvaluationService: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService,
  ) {}

  async main(
    invoiceId: string,
    origin: BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin,
    /** The user who triggered the run, recorded in the rules trace; a system run passes none. */
    account?: AuthenticatedAccount | null,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome> {
    const outcome = await this.resolveService.main({ invoiceId, origin });
    const { isSupplierAssociated } = await this.rulesEvaluationService.identifySupplier({
      invoiceId,
      ...(account ? { handlerMeta: { currentAccount: account } } : {}),
    });

    return isSupplierAssociated
      ? { ...outcome, supplier: { status: 'ASSIGNED_BY_RULE', tinMismatch: null } }
      : outcome;
  }
}
