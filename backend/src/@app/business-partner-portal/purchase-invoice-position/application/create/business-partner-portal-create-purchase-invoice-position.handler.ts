/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position.module.yaml
 */
import {
  BusinessPartnerPortalCreatePurchaseInvoicePositionInput,
  BusinessPartnerPortalPurchaseInvoicePosition,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePurchaseInvoicePositionService } from '@app/business-partner-portal/purchase-invoice-position/application/create/business-partner-portal-create-purchase-invoice-position.service.js';
import { BusinessPartnerPortalFindPurchaseInvoicePositionByIdService } from '@app/business-partner-portal/purchase-invoice-position/application/find/business-partner-portal-find-purchase-invoice-position-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoicePositionFieldSchema } from '@app/business-partner-portal/purchase-invoice-position/domain/index.js';
import {
  ApplySchema,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueService } from '../custom-field-value/business-partner-portal-purchase-invoice-position-custom-field-value.service.js';

@Injectable()
export class BusinessPartnerPortalCreatePurchaseInvoicePositionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreatePurchaseInvoicePositionService,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoicePositionByIdService,
    private readonly customFieldValueService: BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
  ) {}

  @EmitEvent('businessPartnerPortal.purchaseInvoicePosition.created')
  @ApplySchema({
    schema: BusinessPartnerPortalPurchaseInvoicePositionFieldSchema,
    operation: 'create',
  })
  async main(
    payload: BusinessPartnerPortalCreatePurchaseInvoicePositionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoicePosition> {
    const { customFieldValues, ...basePayload } = payload;

    await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      await this.createService.main(basePayload, txHandlerMeta);
      await this.customFieldValueService.save(payload.id, customFieldValues, 'create', {
        transaction: tx,
      });
    });

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
