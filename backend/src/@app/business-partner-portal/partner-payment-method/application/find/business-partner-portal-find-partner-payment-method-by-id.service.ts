/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { BusinessPartnerPortalPartnerPaymentMethod } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePartnerPaymentMethodRepository } from '@app/business-partner-portal/partner-payment-method/infrastructure/drizzle/business-partner-portal-drizzle-partner-payment-method.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPartnerPaymentMethodByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePartnerPaymentMethodRepository,
  ) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerPaymentMethod> {
    const partnerPaymentMethod = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return partnerPaymentMethod;
  }
}
