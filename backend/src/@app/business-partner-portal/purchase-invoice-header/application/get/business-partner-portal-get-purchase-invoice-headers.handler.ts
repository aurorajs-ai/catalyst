/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceHeader } from '@api/graphql.js';
import { BusinessPartnerPortalGetPurchaseInvoiceHeadersService } from '@app/business-partner-portal/purchase-invoice-header/application/get/business-partner-portal-get-purchase-invoice-headers.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema } from '@app/business-partner-portal/purchase-invoice-header/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetPurchaseInvoiceHeadersHandler {
  constructor(private readonly getService: BusinessPartnerPortalGetPurchaseInvoiceHeadersService) {}

  @Format(BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeader[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
