// Leaf paths, like the other invoice services the flow reaches: a barrel import would close the
// require cycle documented in index.ts.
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
import type { BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin } from '../purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.types.js';

/**
 * Sends an invoice back into the flow after extraction: identify, decide step 2, move. The step 2
 * profile reads the supplier rows only when the invoice has a supplier, so every return that can
 * change the supplier decides step 2 again on what the identification stored: the end of extraction
 * (`RECEIVED`), the supplier master release and the reprocess from review. Step 2 needed moves the
 * invoice to `EXTENDING`; otherwise to `EXTRACTED`.
 *
 * Step 2 is needed when a profile field was never requested for the invoice, or while its doubt is
 * open (its document is `DOUBTFUL` and `doubtAcceptedAt` is null). So a doubtful invoice goes to
 * `EXTENDING` whether or not its supplier is concluded: the reconciliation does not depend on the
 * supplier, and step 2 is what ends the invoice in `IN_REVIEW` with `DOUBTFUL_DOCUMENT`. This routine
 * never sets a supplier issue: `PROCESSING` identifies again and the verdict sets them.
 *
 * The move is conditional: it happens only if the row, locked in the transaction of the move, is
 * still in `fromStateCode`; otherwise it returns `null` having written nothing. With an `account` the
 * move is the manual transition of that user (its roles are checked).
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-040
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-056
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
  }: {
    invoiceId: string;
    fromStateCode: string;
    origin: BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin;
    account?: AuthenticatedAccount | null;
    /** Written in the move, in the same update as the state. */
    changes?: Pick<
      BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverInput,
      'invoiceChanges' | 'issueChanges'
    >;
  }): Promise<BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverResult | null> {
    // Identifies so the step 2 decision reads the profile of the identified supplier. The supplier
    // issues are set when PROCESSING identifies again.
    await this.identificationService.main(invoiceId, origin, account);

    const { decision } = await this.stepTwoDecisionService.main(invoiceId);

    return await this.stateMover.moveToIfIn(
      invoiceId,
      fromStateCode,
      decision.isNeeded ? STATE.EXTENDING : STATE.EXTRACTED,
      { ...changes, account: account ?? undefined },
    );
  }
}
