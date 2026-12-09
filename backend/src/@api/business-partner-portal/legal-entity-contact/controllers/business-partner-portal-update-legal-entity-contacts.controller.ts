/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import {
  BusinessPartnerPortalLegalEntityContactDto,
  BusinessPartnerPortalUpdateLegalEntityContactsDto,
} from '@api/business-partner-portal/legal-entity-contact/index.js';
import { BusinessPartnerPortalUpdateLegalEntityContactsHandler } from '@app/business-partner-portal/legal-entity-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] legal-entity-contact')
@Controller('business-partner-portal/legal-entity-contacts/update')
@Auth('businessPartnerPortal.legalEntityContact.update')
export class BusinessPartnerPortalUpdateLegalEntityContactsController {
  constructor(private readonly handler: BusinessPartnerPortalUpdateLegalEntityContactsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update legal-entity-contacts' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalLegalEntityContactDto,
  })
  async main(
    @Body('payload') payload: BusinessPartnerPortalUpdateLegalEntityContactsDto,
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
