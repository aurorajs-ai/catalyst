/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import { BusinessPartnerPortalPaymentMethod } from '@api/graphql.js';
import { BusinessPartnerPortalDeletePaymentMethodByIdService } from '@app/business-partner-portal/payment-method/application/delete/business-partner-portal-delete-payment-method-by-id.service.js';
import { BusinessPartnerPortalFindPaymentMethodByIdService } from '@app/business-partner-portal/payment-method/application/find/business-partner-portal-find-payment-method-by-id.service.js';
import { BusinessPartnerPortalPaymentMethodFieldSchema } from '@app/business-partner-portal/payment-method/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeletePaymentMethodByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeletePaymentMethodByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPaymentMethodByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.paymentMethod.deleted')
  @Format(BusinessPartnerPortalPaymentMethodFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentMethod> {
    const paymentMethod = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!paymentMethod) {
      throw new NotFoundException(`BusinessPartnerPortalPaymentMethod with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return paymentMethod;
  }
}
