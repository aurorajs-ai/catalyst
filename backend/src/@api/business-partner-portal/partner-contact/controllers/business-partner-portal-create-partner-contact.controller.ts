/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import {
  BusinessPartnerPortalCreatePartnerContactDto,
  BusinessPartnerPortalPartnerContactDto,
} from '@api/business-partner-portal/partner-contact';
import { IamAccount } from '@api/graphql';
import { BusinessPartnerPortalCreatePartnerContactHandler } from '@app/business-partner-portal/partner-contact';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

/**
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    See the sibling resolver's header comment.
 */
@ApiTags('[business-partner-portal] partner-contact')
@Controller('business-partner-portal/partner-contact/create')
@Auth('businessPartnerPortal.partnerContact.create')
export class BusinessPartnerPortalCreatePartnerContactController {
  constructor(private readonly handler: BusinessPartnerPortalCreatePartnerContactHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create partner-contact' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalPartnerContactDto,
  })
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Body() payload: BusinessPartnerPortalCreatePartnerContactDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      currentAccount,
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
