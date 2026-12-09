/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import {
  BusinessPartnerPortalCreatePartnerPaymentMethodInput,
  BusinessPartnerPortalPartnerPaymentMethod,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePartnerPaymentMethodService } from '@app/business-partner-portal/partner-payment-method/application/create/business-partner-portal-create-partner-payment-method.service.js';
import { BusinessPartnerPortalFindPartnerPaymentMethodByIdService } from '@app/business-partner-portal/partner-payment-method/application/find/business-partner-portal-find-partner-payment-method-by-id.service.js';
import { BusinessPartnerPortalPartnerPaymentMethodFieldSchema } from '@app/business-partner-portal/partner-payment-method/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreatePartnerPaymentMethodHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreatePartnerPaymentMethodService,
    private readonly findByIdService: BusinessPartnerPortalFindPartnerPaymentMethodByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.partnerPaymentMethod.created')
  @ApplySchema({
    schema: BusinessPartnerPortalPartnerPaymentMethodFieldSchema,
    operation: 'create',
  })
  async main(
    payload: BusinessPartnerPortalCreatePartnerPaymentMethodInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerPaymentMethod> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
