/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
import { IamAccount, Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain/index.js';
import { BusinessPartnerPortalPaginatePartnerContactsHandler } from '@app/business-partner-portal/partner-contact/index.js';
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
export class BusinessPartnerPortalPaginatePartnerContactsResolver {
  constructor(private readonly handler: BusinessPartnerPortalPaginatePartnerContactsHandler) {}

  @Query('businessPartnerPortalPaginatePartnerContacts')
  @TenantConstraint({
    accountIndex: 0,
    constraintIndex: 2,
    targetProperty: 'tenantId',
    isArray: false,
    nullable: false,
    queryStatementIndex: 1,
    fieldSchema: BusinessPartnerPortalPartnerContactFieldSchema,
    allowedRelations: ['tenant', 'businessPartner', 'account'],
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
