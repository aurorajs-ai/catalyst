/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import { BusinessPartnerPortalPaymentCollectionMode } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePaymentCollectionModeRepository } from '@app/business-partner-portal/payment-collection-mode/infrastructure/drizzle/business-partner-portal-drizzle-payment-collection-mode.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginatePaymentCollectionModesService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePaymentCollectionModeRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<BusinessPartnerPortalPaymentCollectionMode>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
