/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 */
import { IamAccount, Pagination } from '@api/graphql';
import { BusinessPartnerPortalPaginateBusinessPartnersHandler } from '@app/business-partner-portal/business-partner';
import { Auth } from '@aurora/decorators';
import {
  CurrentAccount,
  QueryStatement,
  TenantConstraint,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.businessPartner.get')
export class BusinessPartnerPortalPaginateBusinessPartnersResolver {
  constructor(private readonly handler: BusinessPartnerPortalPaginateBusinessPartnersHandler) {}

  @Query('businessPartnerPortalPaginateBusinessPartners')
  // Hand-applied: the YAML stays `hasTenant: false` (reason beside that flag) — re-apply after regen.
  @TenantConstraint({
    accountIndex: 0,
    queryStatementIndex: 1,
    constraintIndex: 2,
    targetProperty: 'tenantId',
    isArray: false,
    nullable: false,
    tenantRelations: [
      { relation: 'contacts', targetProperty: 'tenantId', isArray: false, nullable: false },
    ],
  })
  async main(
    @CurrentAccount() account: IamAccount,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(account, queryStatement, constraint, {
      timezone,
    });
  }
}
