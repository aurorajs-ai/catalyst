/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
 */
import { BusinessPartnerPortalSalesInvoicePosition } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleSalesInvoicePositionRepository } from '@app/business-partner-portal/sales-invoice-position/infrastructure/drizzle/business-partner-portal-drizzle-sales-invoice-position.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindSalesInvoicePositionService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleSalesInvoicePositionRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSalesInvoicePosition> {
    const salesInvoicePosition = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return salesInvoicePosition;
  }
}
