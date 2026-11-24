/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { BusinessPartnerPortalCreatePartnerPaymentMethodInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePartnerPaymentMethodRepository } from '@app/business-partner-portal/partner-payment-method/infrastructure/drizzle/business-partner-portal-drizzle-partner-payment-method.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalCreatePartnerPaymentMethodService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePartnerPaymentMethodRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalCreatePartnerPaymentMethodInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
