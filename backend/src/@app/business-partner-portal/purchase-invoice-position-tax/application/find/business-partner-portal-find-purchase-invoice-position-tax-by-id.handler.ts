/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoicePositionTax } from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/find/business-partner-portal-find-purchase-invoice-position-tax-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoicePositionTaxFieldSchema } from '@app/business-partner-portal/purchase-invoice-position-tax/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdService,
  ) {}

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

    return purchaseInvoicePositionTax;
  }
}
