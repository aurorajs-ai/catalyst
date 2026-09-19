/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import { BusinessPartnerPortalCreatePaymentCollectionModeInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePaymentCollectionModeRepository } from '@app/business-partner-portal/payment-collection-mode/infrastructure/drizzle/business-partner-portal-drizzle-payment-collection-mode.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalCreatePaymentCollectionModeService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePaymentCollectionModeRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalCreatePaymentCollectionModeInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
