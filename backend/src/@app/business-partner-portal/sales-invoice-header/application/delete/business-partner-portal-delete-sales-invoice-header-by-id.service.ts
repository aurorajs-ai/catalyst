/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import { BusinessPartnerPortalDrizzleSalesInvoiceHeaderRepository } from '@app/business-partner-portal/sales-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-sales-invoice-header.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeleteSalesInvoiceHeaderByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleSalesInvoiceHeaderRepository,
  ) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const salesInvoiceHeader = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(salesInvoiceHeader.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
