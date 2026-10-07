import { Injectable } from '@nestjs/common';
import { BusinessPartnerPortalPurchaseInvoiceDuplicateService } from './business-partner-portal-purchase-invoice-duplicate.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService } from './business-partner-portal-purchase-invoice-identification-resolve.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService } from './business-partner-portal-purchase-invoice-identification-verdict.service.js';
import type { BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin } from './business-partner-portal-purchase-invoice-identification.types.js';

/**
 * The identification pipeline: resolve, verdict, then the duplicate check. The outcome of the first is the whole input of
 * the second; the CIF-equivalence rules (T-135) go between them. It reads data already stored, so
 * running it again never calls the OCR provider nor an AI. The duplicate check comes last because it
 * only applies to an invoice the verdict left in `EXTRACTED`.
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceIdentificationService {
  constructor(
    private readonly resolveService: BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService,
    private readonly verdictService: BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService,
    private readonly duplicateService: BusinessPartnerPortalPurchaseInvoiceDuplicateService,
  ) {}

  async main(
    invoiceId: string,
    origin: BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin,
  ): Promise<void> {
    const outcome = await this.resolveService.main({ invoiceId, origin });

    await this.verdictService.main(outcome);
    await this.duplicateService.main(invoiceId);
  }
}
