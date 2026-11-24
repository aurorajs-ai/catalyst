/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoicePosition } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoicePositionRepository } from '@app/business-partner-portal/purchase-invoice-position/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-position.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPurchaseInvoicePositionService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePurchaseInvoicePositionRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoicePosition> {
    const purchaseInvoicePosition = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return purchaseInvoicePosition;
  }
}
