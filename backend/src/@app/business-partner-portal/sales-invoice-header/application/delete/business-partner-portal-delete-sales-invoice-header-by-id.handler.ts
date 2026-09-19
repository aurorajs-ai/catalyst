/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import { BusinessPartnerPortalSalesInvoiceHeader } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteSalesInvoiceHeaderByIdService } from '@app/business-partner-portal/sales-invoice-header/application/delete/business-partner-portal-delete-sales-invoice-header-by-id.service.js';
import { BusinessPartnerPortalFindSalesInvoiceHeaderByIdService } from '@app/business-partner-portal/sales-invoice-header/application/find/business-partner-portal-find-sales-invoice-header-by-id.service.js';
import { BusinessPartnerPortalSalesInvoiceHeaderFieldSchema } from '@app/business-partner-portal/sales-invoice-header/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteSalesInvoiceHeaderByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeleteSalesInvoiceHeaderByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindSalesInvoiceHeaderByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.salesInvoiceHeader.deleted')
  @Format(BusinessPartnerPortalSalesInvoiceHeaderFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSalesInvoiceHeader> {
    const salesInvoiceHeader = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!salesInvoiceHeader) {
      throw new NotFoundException(
        `BusinessPartnerPortalSalesInvoiceHeader with id: ${id}, not found`,
      );
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return salesInvoiceHeader;
  }
}
