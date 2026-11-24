/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { BusinessPartnerPortalPartnerPaymentMethod } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePartnerPaymentMethodRepository } from '@app/business-partner-portal/partner-payment-method/infrastructure/drizzle/business-partner-portal-drizzle-partner-payment-method.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginatePartnerPaymentMethodsService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzlePartnerPaymentMethodRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<BusinessPartnerPortalPartnerPaymentMethod>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
