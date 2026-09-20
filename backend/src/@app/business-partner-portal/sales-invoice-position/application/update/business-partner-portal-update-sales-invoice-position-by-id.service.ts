/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
 */
import { BusinessPartnerPortalUpdateSalesInvoicePositionByIdInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleSalesInvoicePositionRepository } from '@app/business-partner-portal/sales-invoice-position/infrastructure/drizzle/business-partner-portal-drizzle-sales-invoice-position.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdateSalesInvoicePositionByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleSalesInvoicePositionRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalUpdateSalesInvoicePositionByIdInput,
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
