/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
 */
import {
  BusinessPartnerPortalCreatePurchaseInvoicePositionTaxInput,
  BusinessPartnerPortalPurchaseInvoicePositionTax,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePurchaseInvoicePositionTaxService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/create/business-partner-portal-create-purchase-invoice-position-tax.service.js';
import { BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/find/business-partner-portal-find-purchase-invoice-position-tax-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoicePositionTaxFieldSchema } from '@app/business-partner-portal/purchase-invoice-position-tax/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreatePurchaseInvoicePositionTaxHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreatePurchaseInvoicePositionTaxService,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.purchaseInvoicePositionTax.created')
  @ApplySchema({
    schema: BusinessPartnerPortalPurchaseInvoicePositionTaxFieldSchema,
    operation: 'create',
  })
  async main(
    payload: BusinessPartnerPortalCreatePurchaseInvoicePositionTaxInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoicePositionTax> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
