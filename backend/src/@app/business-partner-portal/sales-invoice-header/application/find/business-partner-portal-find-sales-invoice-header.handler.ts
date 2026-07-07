/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import { BusinessPartnerPortalSalesInvoiceHeader } from '@api/graphql';
import { BusinessPartnerPortalFindSalesInvoiceHeaderService } from '@app/business-partner-portal/sales-invoice-header';
import { BusinessPartnerPortalSalesInvoiceHeaderFieldSchema } from '@app/business-partner-portal/sales-invoice-header/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindSalesInvoiceHeaderHandler {
  constructor(private readonly findService: BusinessPartnerPortalFindSalesInvoiceHeaderService) {}

  @Format(BusinessPartnerPortalSalesInvoiceHeaderFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSalesInvoiceHeader> {
    const salesInvoiceHeader = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!salesInvoiceHeader) {
      throw new NotFoundException(`BusinessPartnerPortalSalesInvoiceHeader not found`);
    }

    return salesInvoiceHeader;
  }
}
