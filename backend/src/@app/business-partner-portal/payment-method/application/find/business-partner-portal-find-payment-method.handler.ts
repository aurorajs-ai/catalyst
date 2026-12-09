/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import { BusinessPartnerPortalPaymentMethod } from '@api/graphql.js';
import { BusinessPartnerPortalFindPaymentMethodService } from '@app/business-partner-portal/payment-method/application/find/business-partner-portal-find-payment-method.service.js';
import { BusinessPartnerPortalPaymentMethodFieldSchema } from '@app/business-partner-portal/payment-method/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPaymentMethodHandler {
  constructor(private readonly findService: BusinessPartnerPortalFindPaymentMethodService) {}

  @Format(BusinessPartnerPortalPaymentMethodFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentMethod> {
    const paymentMethod = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!paymentMethod) {
      throw new NotFoundException(`BusinessPartnerPortalPaymentMethod not found`);
    }

    return paymentMethod;
  }
}
