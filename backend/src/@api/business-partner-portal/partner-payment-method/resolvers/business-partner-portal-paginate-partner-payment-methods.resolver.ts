/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginatePartnerPaymentMethodsHandler } from '@app/business-partner-portal/partner-payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerPaymentMethod.get')
export class BusinessPartnerPortalPaginatePartnerPaymentMethodsResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalPaginatePartnerPaymentMethodsHandler,
  ) {}

  @Query('businessPartnerPortalPaginatePartnerPaymentMethods')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
