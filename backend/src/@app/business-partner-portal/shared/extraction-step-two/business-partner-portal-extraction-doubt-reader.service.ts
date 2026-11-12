import { BusinessPartnerPortalSupplierDocumentClassificationEnum } from '@api/graphql.js';
// Leaf path, like the other invoice services the identification pipeline reaches: a barrel import
// would close the require cycle documented in shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalGetSupplierDocumentsService } from '@app/business-partner-portal/supplier-document/application/get/business-partner-portal-get-supplier-documents.service.js';
import type { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import type { BusinessPartnerPortalExtractionStepTwoSnapshot } from './business-partner-portal-extraction-step-two-values.types.js';

export interface BusinessPartnerPortalExtractionDoubt {
  /** The linked document was classified `DOUBTFUL`. */
  isDoubtful: boolean;
  /** Always empty: no confidence is stored, so no field is blamed for the doubt by confidence. */
  fields: Array<{ field: string; confidence: number }>;
}

/**
 * Reads, from persisted data, whether an invoice is doubtful (its linked document is classified
 * `DOUBTFUL`).
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-061
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-064
 * @rule BR-BPP-SUPPLIER-DOCUMENT-024
 */
@Injectable()
export class BusinessPartnerPortalExtractionDoubtReaderService {
  constructor(
    private readonly getSupplierDocumentsService: BusinessPartnerPortalGetSupplierDocumentsService,
  ) {}

  async main(
    invoiceId: string,
    _snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot | null,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalExtractionDoubt> {
    const [document] = await this.getSupplierDocumentsService.main(
      { where: { purchaseInvoiceHeaderId: { eq: invoiceId } }, limit: 1 },
      undefined,
      handlerMeta,
    );

    return {
      isDoubtful:
        document?.classification ===
        BusinessPartnerPortalSupplierDocumentClassificationEnum.DOUBTFUL,
      fields: [],
    };
  }
}
