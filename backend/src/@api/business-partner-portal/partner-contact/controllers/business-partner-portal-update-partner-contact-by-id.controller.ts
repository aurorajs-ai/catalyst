/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import {
  BusinessPartnerPortalPartnerContactDto,
  BusinessPartnerPortalUpdatePartnerContactByIdDto,
} from '@api/business-partner-portal/partner-contact';
import { IamAccount } from '@api/graphql';
import { BusinessPartnerPortalUpdatePartnerContactByIdHandler } from '@app/business-partner-portal/partner-contact';
import { Auth } from '@aurora/decorators';
import {
  Auditing,
  AuditingMeta,
  CurrentAccount,
  QueryStatement,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

/**
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    See the sibling resolver's header comment.
 */
@ApiTags('[business-partner-portal] partner-contact')
@Controller('business-partner-portal/partner-contact/update')
@Auth('businessPartnerPortal.partnerContact.update')
export class BusinessPartnerPortalUpdatePartnerContactByIdController {
  constructor(private readonly handler: BusinessPartnerPortalUpdatePartnerContactByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update partner-contact by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalPartnerContactDto,
  })
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Body() payload: BusinessPartnerPortalUpdatePartnerContactByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      currentAccount,
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
