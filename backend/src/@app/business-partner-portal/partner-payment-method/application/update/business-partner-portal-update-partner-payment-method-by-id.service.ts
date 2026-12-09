/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { BusinessPartnerPortalUpdatePartnerPaymentMethodByIdInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePartnerPaymentMethodRepository } from '@app/business-partner-portal/partner-payment-method/infrastructure/drizzle/business-partner-portal-drizzle-partner-payment-method.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdatePartnerPaymentMethodByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePartnerPaymentMethodRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalUpdatePartnerPaymentMethodByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
