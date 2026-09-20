/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateSalesInvoicePositionInput,
  BusinessPartnerPortalSalesInvoicePosition,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateSalesInvoicePositionService } from '@app/business-partner-portal/sales-invoice-position/application/create/business-partner-portal-create-sales-invoice-position.service.js';
import { BusinessPartnerPortalFindSalesInvoicePositionByIdService } from '@app/business-partner-portal/sales-invoice-position/application/find/business-partner-portal-find-sales-invoice-position-by-id.service.js';
import { BusinessPartnerPortalSalesInvoicePositionFieldSchema } from '@app/business-partner-portal/sales-invoice-position/domain/index.js';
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
  @ApplySchema({
    schema: BusinessPartnerPortalSalesInvoicePositionFieldSchema,
    operation: 'create',
  })
  async main(
    payload: BusinessPartnerPortalCreateSalesInvoicePositionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSalesInvoicePosition> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
