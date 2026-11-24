/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import {
  BusinessPartnerPortalCreatePaymentMethodInput,
  BusinessPartnerPortalPaymentMethod,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePaymentMethodService } from '@app/business-partner-portal/payment-method/application/create/business-partner-portal-create-payment-method.service.js';
import { BusinessPartnerPortalFindPaymentMethodByIdService } from '@app/business-partner-portal/payment-method/application/find/business-partner-portal-find-payment-method-by-id.service.js';
import { BusinessPartnerPortalPaymentMethodFieldSchema } from '@app/business-partner-portal/payment-method/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreatePaymentMethodHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreatePaymentMethodService,
    private readonly findByIdService: BusinessPartnerPortalFindPaymentMethodByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.paymentMethod.created')
  @ApplySchema({ schema: BusinessPartnerPortalPaymentMethodFieldSchema, operation: 'create' })
  async main(
    payload: BusinessPartnerPortalCreatePaymentMethodInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentMethod> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
