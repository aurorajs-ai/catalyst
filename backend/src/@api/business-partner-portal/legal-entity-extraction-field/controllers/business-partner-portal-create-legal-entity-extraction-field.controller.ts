/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalCreateLegalEntityExtractionFieldDto,
  BusinessPartnerPortalLegalEntityExtractionFieldDto,
} from '@api/business-partner-portal/legal-entity-extraction-field/index.js';
import { BusinessPartnerPortalCreateLegalEntityExtractionFieldHandler } from '@app/business-partner-portal/legal-entity-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] legal-entity-extraction-field')
@Controller('business-partner-portal/legal-entity-extraction-field/create')
@Auth('businessPartnerPortal.legalEntityExtractionField.create')
export class BusinessPartnerPortalCreateLegalEntityExtractionFieldController {
  constructor(
    private readonly handler: BusinessPartnerPortalCreateLegalEntityExtractionFieldHandler,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create legal-entity-extraction-field' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalLegalEntityExtractionFieldDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalCreateLegalEntityExtractionFieldDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
