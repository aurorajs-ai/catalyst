/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-mode.aurora.yaml
 */
import {
  BusinessPartnerPortalCreatePaymentModeInput,
  BusinessPartnerPortalPaymentMode,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePaymentModeService } from '@app/business-partner-portal/payment-mode/application/create/business-partner-portal-create-payment-mode.service.js';
import { BusinessPartnerPortalFindPaymentModeByIdService } from '@app/business-partner-portal/payment-mode/application/find/business-partner-portal-find-payment-mode-by-id.service.js';
import { BusinessPartnerPortalPaymentModeFieldSchema } from '@app/business-partner-portal/payment-mode/domain/index.js';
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
  @ApplySchema({ schema: BusinessPartnerPortalPaymentModeFieldSchema, operation: 'create' })
  async main(
    payload: BusinessPartnerPortalCreatePaymentModeInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentMode> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
