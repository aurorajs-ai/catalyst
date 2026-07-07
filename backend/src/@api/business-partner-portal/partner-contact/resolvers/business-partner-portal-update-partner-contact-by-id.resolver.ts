/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import {
  BusinessPartnerPortalPartnerContact,
  BusinessPartnerPortalUpdatePartnerContactByIdInput,
  IamAccount,
} from '@api/graphql';
import { BusinessPartnerPortalUpdatePartnerContactByIdHandler } from '@app/business-partner-portal/partner-contact';
import { Auth } from '@aurora/decorators';
import {
  Auditing,
  AuditingMeta,
  CurrentAccount,
  QueryStatement,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

/**
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    See business-partner-portal-create-partner-contact.resolver.ts.
 */
@Resolver()
@Auth('businessPartnerPortal.partnerContact.update')
export class BusinessPartnerPortalUpdatePartnerContactByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdatePartnerContactByIdHandler) {}

  @Mutation('businessPartnerPortalUpdatePartnerContactById')
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Args('payload') payload: BusinessPartnerPortalUpdatePartnerContactByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPartnerContact> {
    return await this.handler.main(payload, constraint, {
      currentAccount,
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
