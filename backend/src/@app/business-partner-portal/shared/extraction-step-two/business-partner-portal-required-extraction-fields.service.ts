import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
// Leaf paths, like the other invoice services the identification pipeline reaches: a barrel import
// would close the require cycle documented in shared/purchase-invoice-extraction/index.ts.
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { uuid, type HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { BusinessPartnerPortalExtractionProfileService } from '../services/business-partner-portal-extraction-profile.service.js';
import { businessPartnerPortalCheckRequiredExtractionFields } from './business-partner-portal-check-required-extraction-fields.function.js';
import { BusinessPartnerPortalExtractionStepTwoCurrentValuesService } from './business-partner-portal-extraction-step-two-current-values.service.js';

/**
 * The required-fields check of the identification pipeline. It reads the `isRequired` fields of the
 * effective profile against what the invoice holds now. When any is missing, ONE transaction
 * writes the `REQUIRED_EXTRACTION_FIELDS_MISSING` trace and moves the invoice `EXTRACTED` to
 * `IN_REVIEW`, and the caller stops the pipeline: no business rules, verdict, duplicate check or tax
 * validation. It runs on every pass of the pipeline and nowhere else: a plain manual save never
 * calls it.
 *
 * @rule BR-BPP-PARTNER-EXTRACTION-FIELD-001
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-029
 */
@Injectable()
export class BusinessPartnerPortalRequiredExtractionFieldsService {
  constructor(
    private readonly profileService: BusinessPartnerPortalExtractionProfileService,
    private readonly currentValuesService: BusinessPartnerPortalExtractionStepTwoCurrentValuesService,
    private readonly stateMover: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
  ) {}

  async main(invoiceId: string, handlerMeta?: HandlerMeta): Promise<{ isMissing: boolean }> {
    const profile = await this.profileService.main(invoiceId, handlerMeta);
    const current = await this.currentValuesService.main(invoiceId, handlerMeta);
    const missing = businessPartnerPortalCheckRequiredExtractionFields({ profile, current });

    if (missing.length === 0) {
      return { isMissing: false };
    }

    await this.stateMover.moveTo(
      invoiceId,
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE.IN_REVIEW,
      undefined,
      async (transactionMeta) => {
        await this.createTraceService.main(
          {
            id: uuid(),
            purchaseInvoiceHeaderId: invoiceId,
            eventType:
              BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.REQUIRED_EXTRACTION_FIELDS_MISSING,
            accountId: null,
            detail: { missing },
          },
          transactionMeta,
        );
      },
    );

    return { isMissing: true };
  }
}
