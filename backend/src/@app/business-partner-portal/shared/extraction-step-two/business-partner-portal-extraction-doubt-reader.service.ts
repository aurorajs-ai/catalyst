import { BusinessPartnerKeysEnum } from '@api/business-partner-portal/shared/types/index.js';
import { BusinessPartnerPortalSupplierDocumentClassificationEnum } from '@api/graphql.js';
// Leaf path, like the other invoice services the identification pipeline reaches: a barrel import
// would close the require cycle documented in shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalGetSupplierDocumentsService } from '@app/business-partner-portal/supplier-document/application/get/business-partner-portal-get-supplier-documents.service.js';
import type { HandlerMeta } from '@aurorajs.dev/core-back';
import {
  IToolsKeyValueConfig,
  TOOLS_KEY_VALUE_CONFIG,
} from '@bridges/tools/key-value/ports/index.js';
import { Inject, Injectable } from '@nestjs/common';
import type { BusinessPartnerPortalExtractionStepTwoSnapshot } from './business-partner-portal-extraction-step-two-values.types.js';
import { businessPartnerPortalFindDoubtCausingFields } from './business-partner-portal-find-doubt-causing-fields.function.js';

export interface BusinessPartnerPortalExtractionDoubt {
  /** The linked document was classified `DOUBTFUL`. */
  isDoubtful: boolean;
  /** The `documentExtraction.doubtThreshold` read; null when not read or not a finite number. */
  threshold: number | null;
  /** The key fields under the threshold with their stored confidence; empty without a threshold. */
  fields: Array<{ field: string; confidence: number }>;
}

/**
 * Reads, from persisted data, whether an invoice is doubtful (its linked document is classified
 * `DOUBTFUL`) and which key fields caused it. The one reader of the doubt threshold: the step 2
 * decision fails on an invalid threshold, the review only skips its warning, so each consumer
 * decides what a null threshold means.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-061
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-064
 * @rule BR-BPP-SUPPLIER-DOCUMENT-024
 */
@Injectable()
export class BusinessPartnerPortalExtractionDoubtReaderService {
  constructor(
    private readonly getSupplierDocumentsService: BusinessPartnerPortalGetSupplierDocumentsService,
    @Inject(TOOLS_KEY_VALUE_CONFIG) private readonly keyValueConfig: IToolsKeyValueConfig,
  ) {}

  async main(
    invoiceId: string,
    snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot | null,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalExtractionDoubt> {
    const [document] = await this.getSupplierDocumentsService.main(
      { where: { purchaseInvoiceHeaderId: { eq: invoiceId } }, limit: 1 },
      undefined,
      handlerMeta,
    );

    if (
      document?.classification !== BusinessPartnerPortalSupplierDocumentClassificationEnum.DOUBTFUL
    ) {
      return { isDoubtful: false, threshold: null, fields: [] };
    }

    const value = await this.keyValueConfig.getKeyValue(
      BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_DOUBT_THRESHOLD,
    );

    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return { isDoubtful: true, threshold: null, fields: [] };
    }

    return {
      isDoubtful: true,
      threshold: value,
      fields: businessPartnerPortalFindDoubtCausingFields(snapshot, value).map((field) => ({
        field,
        confidence: snapshot?.header.confidence[field] ?? 0,
      })),
    };
  }
}
