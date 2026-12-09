/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import {
  BusinessPartnerPortalLegalEntityContactDto,
  BusinessPartnerPortalUpdateLegalEntityContactByIdDto,
} from '@api/business-partner-portal/legal-entity-contact/index.js';
import { BusinessPartnerPortalUpdateLegalEntityContactByIdHandler } from '@app/business-partner-portal/legal-entity-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] legal-entity-contact')
@Controller('business-partner-portal/legal-entity-contact/update')
@Auth('businessPartnerPortal.legalEntityContact.update')
export class BusinessPartnerPortalUpdateLegalEntityContactByIdController {
  constructor(private readonly handler: BusinessPartnerPortalUpdateLegalEntityContactByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update legal-entity-contact by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalLegalEntityContactDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdateLegalEntityContactByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
