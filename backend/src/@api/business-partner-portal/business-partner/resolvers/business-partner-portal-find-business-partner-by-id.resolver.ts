/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 */
import { BusinessPartnerPortalBusinessPartner, IamAccount } from '@api/graphql';
import { BusinessPartnerPortalFindBusinessPartnerByIdHandler } from '@app/business-partner-portal/business-partner';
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
export class BusinessPartnerPortalFindBusinessPartnerByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalFindBusinessPartnerByIdHandler) {}

  @Query('businessPartnerPortalFindBusinessPartnerById')
  // Hand-applied: the YAML stays `hasTenant: false` (reason beside that flag) — re-apply after regen.
  // No `queryStatementIndex`: this signature carries no query statement, so the constraint is the
  // caller's only channel for declaring `contacts`.
  @TenantConstraint({
    accountIndex: 0,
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
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalBusinessPartner> {
    return await this.handler.main(account, id, constraint, {
      timezone,
    });
  }
}
