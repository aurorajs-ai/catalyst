/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateSalesInvoicePositionInput,
  BusinessPartnerPortalSalesInvoicePosition,
} from '@api/graphql';
import {
  BusinessPartnerPortalCreateSalesInvoicePositionService,
  BusinessPartnerPortalFindSalesInvoicePositionByIdService,
} from '@app/business-partner-portal/sales-invoice-position';
import { BusinessPartnerPortalSalesInvoicePositionFieldSchema } from '@app/business-partner-portal/sales-invoice-position/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreateSalesInvoicePositionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreateSalesInvoicePositionService,
    private readonly findByIdService: BusinessPartnerPortalFindSalesInvoicePositionByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.salesInvoicePosition.created')
  @ApplySchema(BusinessPartnerPortalSalesInvoicePositionFieldSchema)
  async main(
    payload: BusinessPartnerPortalCreateSalesInvoicePositionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSalesInvoicePosition> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
