/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import {
  BusinessPartnerPortalCreateExtractionTemplateFieldDto,
  BusinessPartnerPortalExtractionTemplateFieldDto,
} from '@api/business-partner-portal/extraction-template-field/index.js';
import { BusinessPartnerPortalCreateExtractionTemplateFieldHandler } from '@app/business-partner-portal/extraction-template-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] extraction-template-field')
@Controller('business-partner-portal/extraction-template-field/create')
@Auth('businessPartnerPortal.extractionTemplateField.create')
export class BusinessPartnerPortalCreateExtractionTemplateFieldController {
  constructor(
    private readonly handler: BusinessPartnerPortalCreateExtractionTemplateFieldHandler,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create extraction-template-field' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalExtractionTemplateFieldDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalCreateExtractionTemplateFieldDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
