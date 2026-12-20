/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position.module.yaml
 */
import { BusinessPartnerPortalDrizzlePurchaseInvoicePositionRepository } from '@app/business-partner-portal/purchase-invoice-position/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-position.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeletePurchaseInvoicePositionByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePurchaseInvoicePositionRepository,
  ) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const purchaseInvoicePosition = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!purchaseInvoicePosition)
      throw new NotFoundException('BusinessPartnerPortalPurchaseInvoicePosition not found');

    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
