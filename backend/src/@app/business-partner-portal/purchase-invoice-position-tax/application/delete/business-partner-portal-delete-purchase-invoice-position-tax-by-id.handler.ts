/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoicePositionTax } from '@api/graphql.js';
import { BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/delete/business-partner-portal-delete-purchase-invoice-position-tax-by-id.service.js';
import { BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/find/business-partner-portal-find-purchase-invoice-position-tax-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoicePositionTaxFieldSchema } from '@app/business-partner-portal/purchase-invoice-position-tax/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.purchaseInvoicePositionTax.deleted')
  @Format(BusinessPartnerPortalPurchaseInvoicePositionTaxFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoicePositionTax> {
    const purchaseInvoicePositionTax = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!purchaseInvoicePositionTax) {
      throw new NotFoundException(
        `BusinessPartnerPortalPurchaseInvoicePositionTax with id: ${id}, not found`,
      );
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return purchaseInvoicePositionTax;
  }
}
