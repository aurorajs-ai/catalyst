/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-mode.aurora.yaml
 */
import { BusinessPartnerPortalUpdatePaymentModeByIdInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePaymentModeRepository } from '@app/business-partner-portal/payment-mode/infrastructure/drizzle/business-partner-portal-drizzle-payment-mode.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdatePaymentModeByIdService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzlePaymentModeRepository) {}

  async main(
    payload: BusinessPartnerPortalUpdatePaymentModeByIdInput,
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
