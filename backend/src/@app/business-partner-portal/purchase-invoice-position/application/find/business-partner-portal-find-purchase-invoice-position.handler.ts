/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoicePosition } from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoicePositionService } from '@app/business-partner-portal/purchase-invoice-position/application/find/business-partner-portal-find-purchase-invoice-position.service.js';
import { BusinessPartnerPortalPurchaseInvoicePositionFieldSchema } from '@app/business-partner-portal/purchase-invoice-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPurchaseInvoicePositionHandler {
  constructor(
    private readonly findService: BusinessPartnerPortalFindPurchaseInvoicePositionService,
  ) {}

  @Format(BusinessPartnerPortalPurchaseInvoicePositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoicePosition> {
    const purchaseInvoicePosition = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!purchaseInvoicePosition) {
      throw new NotFoundException(`BusinessPartnerPortalPurchaseInvoicePosition not found`);
    }

    return purchaseInvoicePosition;
  }
}
