/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
 */
import { BusinessPartnerPortalSalesInvoicePosition } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteSalesInvoicePositionByIdService } from '@app/business-partner-portal/sales-invoice-position/application/delete/business-partner-portal-delete-sales-invoice-position-by-id.service.js';
import { BusinessPartnerPortalFindSalesInvoicePositionByIdService } from '@app/business-partner-portal/sales-invoice-position/application/find/business-partner-portal-find-sales-invoice-position-by-id.service.js';
import { BusinessPartnerPortalSalesInvoicePositionFieldSchema } from '@app/business-partner-portal/sales-invoice-position/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteSalesInvoicePositionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeleteSalesInvoicePositionByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindSalesInvoicePositionByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.salesInvoicePosition.deleted')
  @Format(BusinessPartnerPortalSalesInvoicePositionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSalesInvoicePosition> {
    const salesInvoicePosition = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!salesInvoicePosition) {
      throw new NotFoundException(
        `BusinessPartnerPortalSalesInvoicePosition with id: ${id}, not found`,
      );
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return salesInvoicePosition;
  }
}
