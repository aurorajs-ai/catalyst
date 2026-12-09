/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import {
  BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownInput,
  BusinessPartnerPortalPurchaseInvoiceTaxBreakdown,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/create/business-partner-portal-create-purchase-invoice-tax-breakdown.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/find/business-partner-portal-find-purchase-invoice-tax-breakdown-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFieldSchema } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownService,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.purchaseInvoiceTaxBreakdown.created')
  @ApplySchema({
    schema: BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFieldSchema,
    operation: 'create',
  })
  async main(
    payload: BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
