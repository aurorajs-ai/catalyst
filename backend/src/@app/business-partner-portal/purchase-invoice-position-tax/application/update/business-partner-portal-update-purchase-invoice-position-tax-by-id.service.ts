/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
 */
import { BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePurchaseInvoicePositionTaxRepository } from '@app/business-partner-portal/purchase-invoice-position-tax/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-position-tax.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePurchaseInvoicePositionTaxRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
