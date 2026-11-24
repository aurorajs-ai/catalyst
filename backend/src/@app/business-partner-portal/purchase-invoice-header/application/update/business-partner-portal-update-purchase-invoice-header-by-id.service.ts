/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 */
import { BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository } from '@app/business-partner-portal/purchase-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-header.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdPayload } from '../business-partner-portal-purchase-invoice-header.payload-types.js';

@Injectable()
export class BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdPayload,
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
