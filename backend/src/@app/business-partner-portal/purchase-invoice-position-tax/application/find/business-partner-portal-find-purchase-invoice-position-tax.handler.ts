/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoicePositionTax } from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoicePositionTaxService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/find/business-partner-portal-find-purchase-invoice-position-tax.service.js';
import { BusinessPartnerPortalPurchaseInvoicePositionTaxFieldSchema } from '@app/business-partner-portal/purchase-invoice-position-tax/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPurchaseInvoicePositionTaxHandler {
  constructor(
    private readonly findService: BusinessPartnerPortalFindPurchaseInvoicePositionTaxService,
  ) {}

  @Format(BusinessPartnerPortalPurchaseInvoicePositionTaxFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoicePositionTax> {
    const purchaseInvoicePositionTax = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!purchaseInvoicePositionTax) {
      throw new NotFoundException(`BusinessPartnerPortalPurchaseInvoicePositionTax not found`);
    }

    return purchaseInvoicePositionTax;
  }
}
