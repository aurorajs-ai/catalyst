/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import { BusinessPartnerPortalSalesInvoiceHeader } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleSalesInvoiceHeaderRepository } from '@app/business-partner-portal/sales-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-sales-invoice-header.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetSalesInvoiceHeadersService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleSalesInvoiceHeaderRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSalesInvoiceHeader[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
