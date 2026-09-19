/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import { BusinessPartnerPortalUpdatePartnerContactByIdInput, IamAccount } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteByIdPartnerContactTenantHandler } from '@app/business-partner-portal/partner-contact/index.js';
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
export class BusinessPartnerPortalDeleteByIdPartnerContactTenantResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalDeleteByIdPartnerContactTenantHandler,
  ) {}

  @Mutation('businessPartnerPortalDeleteByIdPartnerContactTenant')
  @TenantPolicy({ payloadIndex: 0, accountIndex: 1, targetProperty: 'tenantId', isArray: false })
  @TenantConstraint({
    accountIndex: 1,
    constraintIndex: 2,
    targetProperty: 'tenantId',
    isArray: false,
    nullable: false,
  })
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdatePartnerContactByIdInput,
    @CurrentAccount() account: IamAccount,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, account, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
