/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import { BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleSalesInvoiceHeaderRepository } from '@app/business-partner-portal/sales-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-sales-invoice-header.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleSalesInvoiceHeaderRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdInput,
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
