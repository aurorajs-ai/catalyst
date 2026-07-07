/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceHeader } from '@api/graphql';
import {
  BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService,
  BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
} from '@app/business-partner-portal/purchase-invoice-header';
import { BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema } from '@app/business-partner-portal/purchase-invoice-header/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.purchaseInvoiceHeader.deleted')
  @Format(BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeader> {
    const purchaseInvoiceHeader = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!purchaseInvoiceHeader) {
      throw new NotFoundException(
        `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${id}, not found`,
      );
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return purchaseInvoiceHeader;
  }
}
