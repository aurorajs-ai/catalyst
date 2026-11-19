// Leaf paths, like the other invoice services the flow reaches: a barrel import would close the
// require cycle documented in shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.js';
import { Injectable } from '@nestjs/common';
import { BusinessPartnerPortalExtractionDoubtReaderService } from './business-partner-portal-extraction-doubt-reader.service.js';

/**
 * The issues of an invoice sent to review because step 2 failed: `EXTENDING_FAILED`, which offers
 * the repeat, and `DOUBTFUL_DOCUMENT` when the invoice is doubtful and nobody resolved it, so its
 * review can still be accepted. The worker (exhausted attempts, unrecoverable error, value-store
 * rejection) and the producer (failed enqueue) share it.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-080
 */
@Injectable()
export class BusinessPartnerPortalExtractionStepTwoFailureIssuesService {
  constructor(
    private readonly doubtReader: BusinessPartnerPortalExtractionDoubtReaderService,
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
  ) {}

  async main(invoiceId: string): Promise<(typeof ISSUE)[keyof typeof ISSUE][]> {
    const { isDoubtful } = await this.doubtReader.main(invoiceId);
    const invoice = await this.findInvoiceService.main(invoiceId);

    return isDoubtful && !invoice.isDoubtResolved
      ? [ISSUE.EXTENDING_FAILED, ISSUE.DOUBTFUL_DOCUMENT]
      : [ISSUE.EXTENDING_FAILED];
  }
}
