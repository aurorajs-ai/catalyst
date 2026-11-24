/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
import {
  BusinessPartnerPortalCreatePartnerContactInput,
  BusinessPartnerPortalPartnerContact,
  IamAccount,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePartnerContactHandler } from '@app/business-partner-portal/partner-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  Auditing,
  AuditingMeta,
  CurrentAccount,
  TenantPolicy,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerContact.create')
export class BusinessPartnerPortalCreatePartnerContactResolver {
  constructor(private readonly handler: BusinessPartnerPortalCreatePartnerContactHandler) {}

  @Mutation('businessPartnerPortalCreatePartnerContact')
  @TenantPolicy({ payloadIndex: 0, accountIndex: 1, targetProperty: 'tenantId', isArray: false })
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreatePartnerContactInput,
    @CurrentAccount() account: IamAccount,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPartnerContact> {
    return await this.handler.main(payload, account, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
