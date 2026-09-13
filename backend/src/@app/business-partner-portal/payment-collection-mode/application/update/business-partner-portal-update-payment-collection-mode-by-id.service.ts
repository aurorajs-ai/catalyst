/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import { BusinessPartnerPortalUpdatePaymentCollectionModeByIdInput } from '@api/graphql';
import { BusinessPartnerPortalDrizzlePaymentCollectionModeRepository } from '@app/business-partner-portal/payment-collection-mode/infrastructure/drizzle/business-partner-portal-drizzle-payment-collection-mode.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUpdatePaymentCollectionModeByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePaymentCollectionModeRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalUpdatePaymentCollectionModeByIdInput,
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
