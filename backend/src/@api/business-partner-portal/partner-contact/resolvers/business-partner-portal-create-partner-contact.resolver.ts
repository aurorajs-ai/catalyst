/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import {
  BusinessPartnerPortalCreatePartnerContactInput,
  BusinessPartnerPortalPartnerContact,
  IamAccount,
} from '@api/graphql';
import { BusinessPartnerPortalCreatePartnerContactHandler } from '@app/business-partner-portal/partner-contact';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

/**
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    IamCreateAccountHandler's permission-escalation guard (invoked when
 *    payload.isUser=true, design D5/D6) needs the caller's IamAccount. Mirrors
 *    reporting-create-report-favorite.resolver.ts.
 */
@Resolver()
@Auth('businessPartnerPortal.partnerContact.create')
export class BusinessPartnerPortalCreatePartnerContactResolver {
  constructor(private readonly handler: BusinessPartnerPortalCreatePartnerContactHandler) {}

  @Mutation('businessPartnerPortalCreatePartnerContact')
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Args('payload') payload: BusinessPartnerPortalCreatePartnerContactInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPartnerContact> {
    return await this.handler.main(payload, {
      currentAccount,
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
