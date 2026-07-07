/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateSalesInvoiceHeaderInput,
  BusinessPartnerPortalSalesInvoiceHeader,
} from '@api/graphql';
import {
  BusinessPartnerPortalCreateSalesInvoiceHeaderService,
  BusinessPartnerPortalFindSalesInvoiceHeaderByIdService,
} from '@app/business-partner-portal/sales-invoice-header';
import { BusinessPartnerPortalSalesInvoiceHeaderFieldSchema } from '@app/business-partner-portal/sales-invoice-header/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreateSalesInvoiceHeaderHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreateSalesInvoiceHeaderService,
    private readonly findByIdService: BusinessPartnerPortalFindSalesInvoiceHeaderByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.salesInvoiceHeader.created')
  @ApplySchema(BusinessPartnerPortalSalesInvoiceHeaderFieldSchema)
  async main(
    payload: BusinessPartnerPortalCreateSalesInvoiceHeaderInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSalesInvoiceHeader> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
