/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
 */
import { BusinessPartnerPortalCreateSalesInvoicePositionInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleSalesInvoicePositionRepository } from '@app/business-partner-portal/sales-invoice-position/infrastructure/drizzle/business-partner-portal-drizzle-sales-invoice-position.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalCreateSalesInvoicePositionService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleSalesInvoicePositionRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalCreateSalesInvoicePositionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
