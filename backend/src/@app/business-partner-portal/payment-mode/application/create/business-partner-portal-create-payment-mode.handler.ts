/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-mode.aurora.yaml
 */
import {
  BusinessPartnerPortalCreatePaymentModeInput,
  BusinessPartnerPortalPaymentMode,
} from '@api/graphql';
import {
  BusinessPartnerPortalCreatePaymentModeService,
  BusinessPartnerPortalFindPaymentModeByIdService,
} from '@app/business-partner-portal/payment-mode';
import { BusinessPartnerPortalPaymentModeFieldSchema } from '@app/business-partner-portal/payment-mode/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreatePaymentModeHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreatePaymentModeService,
    private readonly findByIdService: BusinessPartnerPortalFindPaymentModeByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.paymentMode.created')
  @ApplySchema(BusinessPartnerPortalPaymentModeFieldSchema)
  async main(
    payload: BusinessPartnerPortalCreatePaymentModeInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentMode> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
