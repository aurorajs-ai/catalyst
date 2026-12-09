/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceTaxBreakdown } from '@api/graphql.js';
import { BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/delete/business-partner-portal-delete-purchase-invoice-tax-breakdown-by-id.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/find/business-partner-portal-find-purchase-invoice-tax-breakdown-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFieldSchema } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.purchaseInvoiceTaxBreakdown.deleted')
  @Format(BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown> {
    const purchaseInvoiceTaxBreakdown = await this.findByIdService.main(
      id,
      constraint,
      handlerMeta,
    );

    if (!purchaseInvoiceTaxBreakdown) {
      throw new NotFoundException(
        `BusinessPartnerPortalPurchaseInvoiceTaxBreakdown with id: ${id}, not found`,
      );
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return purchaseInvoiceTaxBreakdown;
  }
}
