/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
 */
import { BusinessPartnerPortalSalesInvoicePosition } from '@api/graphql.js';
import { BusinessPartnerPortalFindSalesInvoicePositionService } from '@app/business-partner-portal/sales-invoice-position/application/find/business-partner-portal-find-sales-invoice-position.service.js';
import { BusinessPartnerPortalSalesInvoicePositionFieldSchema } from '@app/business-partner-portal/sales-invoice-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindSalesInvoicePositionHandler {
  constructor(private readonly findService: BusinessPartnerPortalFindSalesInvoicePositionService) {}

  @Format(BusinessPartnerPortalSalesInvoicePositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSalesInvoicePosition> {
    const salesInvoicePosition = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!salesInvoicePosition) {
      throw new NotFoundException(`BusinessPartnerPortalSalesInvoicePosition not found`);
    }

    return salesInvoicePosition;
  }
}
