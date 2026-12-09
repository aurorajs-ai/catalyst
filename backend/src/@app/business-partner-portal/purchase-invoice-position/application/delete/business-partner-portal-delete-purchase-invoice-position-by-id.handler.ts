/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoicePosition } from '@api/graphql.js';
import { BusinessPartnerPortalDeletePurchaseInvoicePositionByIdService } from '@app/business-partner-portal/purchase-invoice-position/application/delete/business-partner-portal-delete-purchase-invoice-position-by-id.service.js';
import { BusinessPartnerPortalFindPurchaseInvoicePositionByIdService } from '@app/business-partner-portal/purchase-invoice-position/application/find/business-partner-portal-find-purchase-invoice-position-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoicePositionFieldSchema } from '@app/business-partner-portal/purchase-invoice-position/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeletePurchaseInvoicePositionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeletePurchaseInvoicePositionByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoicePositionByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.purchaseInvoicePosition.deleted')
  @Format(BusinessPartnerPortalPurchaseInvoicePositionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoicePosition> {
    const purchaseInvoicePosition = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!purchaseInvoicePosition) {
      throw new NotFoundException(
        `BusinessPartnerPortalPurchaseInvoicePosition with id: ${id}, not found`,
      );
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return purchaseInvoicePosition;
  }
}
