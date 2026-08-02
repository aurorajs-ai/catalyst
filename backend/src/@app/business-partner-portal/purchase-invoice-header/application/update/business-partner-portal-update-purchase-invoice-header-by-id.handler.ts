/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput,
} from '@api/graphql';
import {
  BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
  BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
} from '@app/business-partner-portal/purchase-invoice-header';
import { BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema } from '@app/business-partner-portal/purchase-invoice-header/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.purchaseInvoiceHeader.updated')
  @ApplySchema(BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema)
  async main(
    payload: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeader> {
    const purchaseInvoiceHeader = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!purchaseInvoiceHeader) {
      throw new NotFoundException(
        `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${payload.id}, not found`,
      );
    }

    const dataToUpdate = Obj.diffAtomic(payload, purchaseInvoiceHeader);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
