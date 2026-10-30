import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
// Leaf paths, like the other invoice services `PROCESSING` reaches: a barrel import would close the
// require cycle documented in shared/purchase-invoice-extraction/index.ts.
import type { BusinessPartnerPortalPurchaseInvoiceIssueChange } from '@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-apply-purchase-invoice-issue-changes.function.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { uuid, type HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { BusinessPartnerPortalExtractionProfileService } from '../services/business-partner-portal-extraction-profile.service.js';
import { businessPartnerPortalCheckRequiredExtractionFields } from './business-partner-portal-check-required-extraction-fields.function.js';
import { BusinessPartnerPortalExtractionStepTwoCurrentValuesService } from './business-partner-portal-extraction-step-two-current-values.service.js';

/**
 * The required-fields check of `PROCESSING`. It reads the `isRequired` fields of the effective
 * profile against what the invoice holds now. It owns `REQUIRED_FIELDS_MISSING`: it reports it as
 * found, with a `REQUIRED_EXTRACTION_FIELDS_MISSING` trace naming the missing fields, or as
 * cleared. It moves nothing and stops no other check: `PROCESSING` decides the exit. A plain
 * manual save never calls it.
 *
 * @rule BR-BPP-PARTNER-EXTRACTION-FIELD-001
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-047
 */
@Injectable()
export class BusinessPartnerPortalRequiredExtractionFieldsService {
  constructor(
    private readonly profileService: BusinessPartnerPortalExtractionProfileService,
    private readonly currentValuesService: BusinessPartnerPortalExtractionStepTwoCurrentValuesService,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
  ) {}

  async main(
    invoiceId: string,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceIssueChange> {
    const profile = await this.profileService.main(invoiceId, handlerMeta);
    const current = await this.currentValuesService.main(invoiceId, handlerMeta);
    const missing = businessPartnerPortalCheckRequiredExtractionFields({ profile, current });

    if (missing.length === 0) {
      return { set: [], clear: [ISSUE.REQUIRED_FIELDS_MISSING] };
    }

    await this.createTraceService.main({
      id: uuid(),
      purchaseInvoiceHeaderId: invoiceId,
      eventType:
        BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.REQUIRED_EXTRACTION_FIELDS_MISSING,
      accountId: null,
      detail: { missing },
    });

    return { set: [ISSUE.REQUIRED_FIELDS_MISSING], clear: [] };
  }
}
