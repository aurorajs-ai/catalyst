/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalCreatePartnerExtractionFieldDto,
  BusinessPartnerPortalPartnerExtractionFieldDto,
} from '@api/business-partner-portal/partner-extraction-field/index.js';
import { BusinessPartnerPortalCreatePartnerExtractionFieldHandler } from '@app/business-partner-portal/partner-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-extraction-field')
@Controller('business-partner-portal/partner-extraction-field/create')
@Auth('businessPartnerPortal.partnerExtractionField.create')
export class BusinessPartnerPortalCreatePartnerExtractionFieldController {
  constructor(private readonly handler: BusinessPartnerPortalCreatePartnerExtractionFieldHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create partner-extraction-field' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalPartnerExtractionFieldDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalCreatePartnerExtractionFieldDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
