// Leaf paths, like the other invoice services the flow reaches: a barrel import would close the
// require cycle documented in index.ts.
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE as STATE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
  type BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverInput,
  type BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverResult,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Injectable } from '@nestjs/common';
import { BusinessPartnerPortalExtractionStepTwoDecisionService } from '../extraction-step-two/business-partner-portal-extraction-step-two-decision.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from '../purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.js';
import type {
  BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin,
  BusinessPartnerPortalPurchaseInvoiceIdentificationSupplierStatus,
} from '../purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.types.js';
import { businessPartnerPortalSupplierIssuesOf } from '../purchase-invoice-identification/business-partner-portal-supplier-issues-of.function.js';

// The supplier statuses that leave the invoice with a supplier: the verdict sets no supplier issue.
const CONCLUDED_SUPPLIER_STATUSES: readonly BusinessPartnerPortalPurchaseInvoiceIdentificationSupplierStatus[] =
  ['ASSIGNED_BY_CHANNEL', 'ASSIGNED_BY_TIN', 'ASSIGNED_BY_RULE', 'KEPT'];

/**
 * Sends an invoice back into the flow after extraction: identify, decide step 2, move. The step 2
 * profile reads the supplier rows only when the invoice has a supplier, so every return that can
 * change the supplier decides step 2 again on what the identification stored: the end of extraction
 * (`RECEIVED`), the supplier master release and the reprocess from review. Step 2 needed moves the
 * invoice to `EXTENDING`; otherwise to `EXTRACTED`.
 *
 * A doubtful invoice (`isDoubtful`, set by the end of extraction) is decided on its supplier first: with
 * the supplier not concluded (`SEVERAL`, `NOT_FOUND`, `TIN_MISMATCH`) it goes to `IN_REVIEW` holding
 * `DOUBTFUL_DOCUMENT` plus the issue of its supplier (`SEVERAL_SUPPLIERS`, `WITHOUT_SUPPLIER`,
 * `SUPPLIER_TIN_MISMATCH`) and step 2 is not decided, so no model is called; with it concluded it
 * goes the usual way. The other callers (supplier release, reprocess) never pass it: their step 2 decision
 * already asks the doubt-causing fields of a doubtful invoice.
 *
 * The move is conditional: it happens only if the row, locked in the transaction of the move, is
 * still in `fromStateCode`; otherwise it returns `null` having written nothing. With an `account` the
 * move is the manual transition of that user (its roles are checked).
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-040
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-062
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-061
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-056
 * @rule BR-BPP-SUPPLIER-DOCUMENT-024
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceExtractionRoutingService {
  constructor(
    private readonly identificationService: BusinessPartnerPortalPurchaseInvoiceIdentificationService,
    private readonly stepTwoDecisionService: BusinessPartnerPortalExtractionStepTwoDecisionService,
    private readonly stateMover: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
  ) {}

  async main({
    invoiceId,
    fromStateCode,
    origin,
    account,
    changes,
    isDoubtful = false,
  }: {
    invoiceId: string;
    fromStateCode: string;
    origin: BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin;
    account?: AuthenticatedAccount | null;
    /** The linked document was classified `DOUBTFUL`: only the end of extraction knows it here. */
    isDoubtful?: boolean;
    /** Written in the move, in the same update as the state. */
    changes?: Pick<
      BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverInput,
      'invoiceChanges' | 'issueChanges'
    >;
  }): Promise<BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverResult | null> {
    // Identifies so the step 2 decision reads the profile of the identified supplier. Supplier issues
    // are set here only for a doubtful invoice, which moves to review on the result; any other
    // invoice gets them when PROCESSING identifies again.
    const outcome = await this.identificationService.main(invoiceId, origin, account);

    if (isDoubtful && !CONCLUDED_SUPPLIER_STATUSES.includes(outcome.supplier.status)) {
      return await this.stateMover.moveToIfIn(invoiceId, fromStateCode, STATE.IN_REVIEW, {
        ...changes,
        issueChanges: {
          ...changes?.issueChanges,
          add: [
            ...(changes?.issueChanges?.add ?? []),
            ISSUE.DOUBTFUL_DOCUMENT,
            ...businessPartnerPortalSupplierIssuesOf(outcome.supplier),
          ],
        },
        account: account ?? undefined,
      });
    }

    const { decision } = await this.stepTwoDecisionService.main(invoiceId);

    return await this.stateMover.moveToIfIn(
      invoiceId,
      fromStateCode,
      decision.isNeeded ? STATE.EXTENDING : STATE.EXTRACTED,
      { ...changes, account: account ?? undefined },
    );
  }
}
