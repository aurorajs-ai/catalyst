/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import { BusinessPartnerPortalPartnerContact, IamAccount } from '@api/graphql';
import { BusinessPartnerPortalFindPartnerContactByIdHandler } from '@app/business-partner-portal/partner-contact';
import { Auth } from '@aurora/decorators';
import {
  CurrentAccount,
  QueryStatement,
  TenantConstraint,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerContact.get')
export class BusinessPartnerPortalFindPartnerContactByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalFindPartnerContactByIdHandler) {}

  @Query('businessPartnerPortalFindPartnerContactById')
  // `tenantRelations` is hand-added — the generator does not emit it yet, so a regen drops it and
  // with it the scoping of the `businessPartner` edge. Re-apply. No `queryStatementIndex`: this
  // signature carries no query statement, so the constraint is the caller's only channel.
  @TenantConstraint({
    accountIndex: 0,
    constraintIndex: 2,
    targetProperty: 'tenantId',
    isArray: false,
    nullable: false,
    tenantRelations: [
      { relation: 'businessPartner', targetProperty: 'tenantId', isArray: false, nullable: false },
    ],
  })
  async main(
    @CurrentAccount() account: IamAccount,
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalPartnerContact> {
    return await this.handler.main(account, id, constraint, {
      timezone,
    });
  }
}
