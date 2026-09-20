/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateSalesInvoiceHeaderInput,
  BusinessPartnerPortalSalesInvoiceHeader,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateSalesInvoiceHeaderService } from '@app/business-partner-portal/sales-invoice-header/application/create/business-partner-portal-create-sales-invoice-header.service.js';
import { BusinessPartnerPortalFindSalesInvoiceHeaderByIdService } from '@app/business-partner-portal/sales-invoice-header/application/find/business-partner-portal-find-sales-invoice-header-by-id.service.js';
import { BusinessPartnerPortalSalesInvoiceHeaderFieldSchema } from '@app/business-partner-portal/sales-invoice-header/domain/index.js';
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
  @ApplySchema({ schema: BusinessPartnerPortalSalesInvoiceHeaderFieldSchema, operation: 'create' })
  async main(
    payload: BusinessPartnerPortalCreateSalesInvoiceHeaderInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSalesInvoiceHeader> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
