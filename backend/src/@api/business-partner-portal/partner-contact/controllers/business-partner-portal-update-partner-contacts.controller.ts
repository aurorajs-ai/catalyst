/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import {
  BusinessPartnerPortalPartnerContactDto,
  BusinessPartnerPortalUpdatePartnerContactsDto,
} from '@api/business-partner-portal/partner-contact';
import { BusinessPartnerPortalUpdatePartnerContactsHandler } from '@app/business-partner-portal/partner-contact';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-contact')
@Controller('business-partner-portal/partner-contacts/update')
@Auth('businessPartnerPortal.partnerContact.update')
export class BusinessPartnerPortalUpdatePartnerContactsController {
  constructor(private readonly handler: BusinessPartnerPortalUpdatePartnerContactsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update partner-contacts' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalPartnerContactDto,
  })
  async main(
    @Body('payload') payload: BusinessPartnerPortalUpdatePartnerContactsDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
