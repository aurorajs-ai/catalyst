/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import { BusinessPartnerPortalPaymentCollectionMode } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePaymentCollectionModeRepository } from '@app/business-partner-portal/payment-collection-mode/infrastructure/drizzle/business-partner-portal-drizzle-payment-collection-mode.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPaymentCollectionModeByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePaymentCollectionModeRepository,
  ) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentCollectionMode> {
    const paymentCollectionMode = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return paymentCollectionMode;
  }
}
