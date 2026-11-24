/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import { BusinessPartnerPortalPaymentMethod } from '@api/graphql.js';
import { BusinessPartnerPortalFindPaymentMethodByIdService } from '@app/business-partner-portal/payment-method/application/find/business-partner-portal-find-payment-method-by-id.service.js';
import { BusinessPartnerPortalPaymentMethodFieldSchema } from '@app/business-partner-portal/payment-method/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPaymentMethodByIdHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindPaymentMethodByIdService,
  ) {}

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

    return paymentMethod;
  }
}
