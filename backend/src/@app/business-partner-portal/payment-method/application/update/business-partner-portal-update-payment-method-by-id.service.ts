/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import { BusinessPartnerPortalUpdatePaymentMethodByIdInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePaymentMethodRepository } from '@app/business-partner-portal/payment-method/infrastructure/drizzle/business-partner-portal-drizzle-payment-method.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdatePaymentMethodByIdService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzlePaymentMethodRepository) {}

  async main(
    payload: BusinessPartnerPortalUpdatePaymentMethodByIdInput,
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
