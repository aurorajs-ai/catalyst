/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { BusinessPartnerPortalPartnerPaymentMethod } from '@api/graphql.js';
import { BusinessPartnerPortalDeletePartnerPaymentMethodByIdService } from '@app/business-partner-portal/partner-payment-method/application/delete/business-partner-portal-delete-partner-payment-method-by-id.service.js';
import { BusinessPartnerPortalFindPartnerPaymentMethodByIdService } from '@app/business-partner-portal/partner-payment-method/application/find/business-partner-portal-find-partner-payment-method-by-id.service.js';
import { BusinessPartnerPortalPartnerPaymentMethodFieldSchema } from '@app/business-partner-portal/partner-payment-method/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeletePartnerPaymentMethodByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeletePartnerPaymentMethodByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPartnerPaymentMethodByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.partnerPaymentMethod.deleted')
  @Format(BusinessPartnerPortalPartnerPaymentMethodFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerPaymentMethod> {
    const partnerPaymentMethod = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!partnerPaymentMethod) {
      throw new NotFoundException(
        `BusinessPartnerPortalPartnerPaymentMethod with id: ${id}, not found`,
      );
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return partnerPaymentMethod;
  }
}
