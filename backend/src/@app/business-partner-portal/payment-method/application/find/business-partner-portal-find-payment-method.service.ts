/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import { BusinessPartnerPortalPaymentMethod } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePaymentMethodRepository } from '@app/business-partner-portal/payment-method/infrastructure/drizzle/business-partner-portal-drizzle-payment-method.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPaymentMethodService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzlePaymentMethodRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentMethod> {
    const paymentMethod = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return paymentMethod;
  }
}
