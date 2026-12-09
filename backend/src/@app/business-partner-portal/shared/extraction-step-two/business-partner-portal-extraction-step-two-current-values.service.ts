// Leaf paths, like the other invoice services the identification pipeline reaches: a barrel import
// would close the require cycle documented in shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionsService } from '@app/business-partner-portal/purchase-invoice-position/application/get/business-partner-portal-get-purchase-invoice-positions.service.js';
import { BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/get/business-partner-portal-get-purchase-invoice-tax-breakdowns.service.js';
import type { HandlerMeta } from '@aurorajs.dev/core-back';
import {
  IToolsCustomFieldValueStore,
  TOOLS_CUSTOM_FIELD_VALUE_STORE,
} from '@bridges/tools/custom-field/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE } from '../purchase-invoice-extraction/business-partner-portal-purchase-invoice-custom-field-entity-type.constant.js';
import type {
  BusinessPartnerPortalExtractionStepTwoCurrentPosition,
  BusinessPartnerPortalExtractionStepTwoCurrentValues,
} from './business-partner-portal-extraction-step-two-values.types.js';

/**
 * Reads what an invoice holds NOW, the way the step 2 reconciliation and the required-fields check
 * compare it: the header columns and custom values, and every stored position with its own columns
 * and custom values, and every stored tax breakdown row, by code. Reads only. Columns come as the repository returns them (a decimal
 * is a text), and the pure functions normalize both sides before comparing.
 */
@Injectable()
export class BusinessPartnerPortalExtractionStepTwoCurrentValuesService {
  constructor(
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly getPositionsService: BusinessPartnerPortalGetPurchaseInvoicePositionsService,
    private readonly getBreakdownsService: BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsService,
    @Inject(TOOLS_CUSTOM_FIELD_VALUE_STORE)
    private readonly customFieldValues: IToolsCustomFieldValueStore,
  ) {}

  async main(
    invoiceId: string,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalExtractionStepTwoCurrentValues> {
    const entityTypes = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE;
    const options = handlerMeta?.repositoryOptions;

    const invoice = await this.findInvoiceService.main(invoiceId, {}, handlerMeta);
    const headerCustom = await this.customFieldValues.readByKey(
      entityTypes.HEADER,
      invoiceId,
      options,
    );
    const positionRows = await this.getPositionsService.main(
      {
        where: { purchaseInvoiceHeaderId: { eq: invoiceId } },
        order: [{ field: 'positionNumber', dir: 'asc' }],
      },
      undefined,
      handlerMeta,
    );

    const positions: BusinessPartnerPortalExtractionStepTwoCurrentPosition[] = [];
    for (const row of positionRows) {
      positions.push({
        id: row.id,
        positionNumber: row.positionNumber,
        fixed: { ...row },
        custom: await this.customFieldValues.readByKey(entityTypes.POSITION, row.id, options),
      });
    }

    const breakdownRows = await this.getBreakdownsService.main(
      {
        where: { purchaseInvoiceHeaderId: { eq: invoiceId } },
        order: [{ field: 'rowId', dir: 'asc' }],
      },
      undefined,
      handlerMeta,
    );

    return {
      header: { fixed: { ...invoice }, custom: headerCustom },
      positions,
      taxBreakdowns: breakdownRows.map(({ id, percentage, base, amount }, index) => ({
        id,
        breakdownNumber: index + 1,
        fixed: { percentage, base, amount },
      })),
    };
  }
}
