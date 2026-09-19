/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import { BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository } from '@app/business-partner-portal/purchase-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-header.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository,
  ) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const purchaseInvoiceHeader = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(purchaseInvoiceHeader.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
