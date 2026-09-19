/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-mode.aurora.yaml
 */
import { BusinessPartnerPortalPaymentMode } from '@api/graphql.js';
import { BusinessPartnerPortalDeletePaymentModeByIdService } from '@app/business-partner-portal/payment-mode/application/delete/business-partner-portal-delete-payment-mode-by-id.service.js';
import { BusinessPartnerPortalFindPaymentModeByIdService } from '@app/business-partner-portal/payment-mode/application/find/business-partner-portal-find-payment-mode-by-id.service.js';
import { BusinessPartnerPortalPaymentModeFieldSchema } from '@app/business-partner-portal/payment-mode/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeletePaymentModeByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeletePaymentModeByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPaymentModeByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.paymentMode.deleted')
  @Format(BusinessPartnerPortalPaymentModeFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentMode> {
    const paymentMode = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!paymentMode) {
      throw new NotFoundException(`BusinessPartnerPortalPaymentMode with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return paymentMode;
  }
}
