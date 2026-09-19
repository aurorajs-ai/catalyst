/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import {
  BusinessPartnerPortalCreatePaymentCollectionModeInput,
  BusinessPartnerPortalPaymentCollectionMode,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePaymentCollectionModeService } from '@app/business-partner-portal/payment-collection-mode/application/create/business-partner-portal-create-payment-collection-mode.service.js';
import { BusinessPartnerPortalFindPaymentCollectionModeByIdService } from '@app/business-partner-portal/payment-collection-mode/application/find/business-partner-portal-find-payment-collection-mode-by-id.service.js';
import { BusinessPartnerPortalPaymentCollectionModeFieldSchema } from '@app/business-partner-portal/payment-collection-mode/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreatePaymentCollectionModeHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreatePaymentCollectionModeService,
    private readonly findByIdService: BusinessPartnerPortalFindPaymentCollectionModeByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.paymentCollectionMode.created')
  @ApplySchema({
    schema: BusinessPartnerPortalPaymentCollectionModeFieldSchema,
    operation: 'create',
  })
  async main(
    payload: BusinessPartnerPortalCreatePaymentCollectionModeInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentCollectionMode> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
