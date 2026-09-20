/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import { BusinessPartnerPortalPartnerContact, IamAccount } from '@api/graphql.js';
import { BusinessPartnerPortalFindByIdPartnerContactTenantHandler } from '@app/business-partner-portal/partner-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  CurrentAccount,
  QueryStatement,
  TenantConstraint,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerContact.get')
export class BusinessPartnerPortalFindByIdPartnerContactTenantResolver {
  constructor(private readonly handler: BusinessPartnerPortalFindByIdPartnerContactTenantHandler) {}

  @Query('businessPartnerPortalFindByIdPartnerContactTenant')
  @TenantConstraint({
    accountIndex: 0,
    constraintIndex: 2,
    targetProperty: 'tenantId',
    isArray: false,
    nullable: false,
  })
  async main(
    @CurrentAccount() account: IamAccount,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalPartnerContact[]> {
    return await this.handler.main(account, queryStatement, constraint, {
      timezone,
    });
  }
}
