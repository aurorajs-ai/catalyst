/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-trace.module.yaml
 */
import {
  BusinessPartnerPortalCreatePurchaseInvoiceTraceInput,
  BusinessPartnerPortalPurchaseInvoiceTrace,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceTraceByIdService } from '@app/business-partner-portal/purchase-invoice-trace/application/find/business-partner-portal-find-purchase-invoice-trace-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceTraceFieldSchema } from '@app/business-partner-portal/purchase-invoice-trace/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreatePurchaseInvoiceTraceHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceTraceByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.purchaseInvoiceTrace.created')
  @ApplySchema({
    schema: BusinessPartnerPortalPurchaseInvoiceTraceFieldSchema,
    operation: 'create',
  })
  async main(
    payload: BusinessPartnerPortalCreatePurchaseInvoiceTraceInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceTrace> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
