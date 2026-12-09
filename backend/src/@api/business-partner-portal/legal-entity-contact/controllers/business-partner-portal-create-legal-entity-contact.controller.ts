/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import {
  BusinessPartnerPortalCreateLegalEntityContactDto,
  BusinessPartnerPortalLegalEntityContactDto,
} from '@api/business-partner-portal/legal-entity-contact/index.js';
import { BusinessPartnerPortalCreateLegalEntityContactHandler } from '@app/business-partner-portal/legal-entity-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] legal-entity-contact')
@Controller('business-partner-portal/legal-entity-contact/create')
@Auth('businessPartnerPortal.legalEntityContact.create')
export class BusinessPartnerPortalCreateLegalEntityContactController {
  constructor(private readonly handler: BusinessPartnerPortalCreateLegalEntityContactHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create legal-entity-contact' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalLegalEntityContactDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalCreateLegalEntityContactDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
