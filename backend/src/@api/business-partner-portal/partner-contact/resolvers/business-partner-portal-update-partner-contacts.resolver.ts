/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
import {
  BusinessPartnerPortalPartnerContact,
  BusinessPartnerPortalUpdatePartnerContactsInput,
  IamAccount,
} from '@api/graphql.js';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain/index.js';
import { BusinessPartnerPortalUpdatePartnerContactsHandler } from '@app/business-partner-portal/partner-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  Auditing,
  AuditingMeta,
  CurrentAccount,
  QueryStatement,
  TenantConstraint,
  TenantPolicy,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerContact.update')
export class BusinessPartnerPortalUpdatePartnerContactsResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdatePartnerContactsHandler) {}

  @Mutation('businessPartnerPortalUpdatePartnerContacts')
  @TenantPolicy({
    payloadIndex: 0,
    accountIndex: 1,
    targetProperty: 'tenantId',
    isArray: false,
    requireProperty: false,
  })
  @TenantConstraint({
    accountIndex: 1,
    constraintIndex: 3,
    targetProperty: 'tenantId',
    isArray: false,
    nullable: false,
    queryStatementIndex: 2,
    fieldSchema: BusinessPartnerPortalPartnerContactFieldSchema,
    allowedRelations: ['tenant', 'businessPartner', 'account'],
  })
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdatePartnerContactsInput,
    @CurrentAccount() account: IamAccount,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPartnerContact[]> {
    return await this.handler.main(payload, account, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
