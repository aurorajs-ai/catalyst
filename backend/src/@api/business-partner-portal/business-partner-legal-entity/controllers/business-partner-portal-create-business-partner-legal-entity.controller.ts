/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import {
  BusinessPartnerPortalBusinessPartnerLegalEntityDto,
  BusinessPartnerPortalCreateBusinessPartnerLegalEntityDto,
} from '@api/business-partner-portal/business-partner-legal-entity/index.js';
import { BusinessPartnerPortalCreateBusinessPartnerLegalEntityHandler } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] business-partner-legal-entity')
@Controller('business-partner-portal/business-partner-legal-entity/create')
@Auth('businessPartnerPortal.businessPartnerLegalEntity.create')
export class BusinessPartnerPortalCreateBusinessPartnerLegalEntityController {
  constructor(
    private readonly handler: BusinessPartnerPortalCreateBusinessPartnerLegalEntityHandler,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create business-partner-legal-entity' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalBusinessPartnerLegalEntityDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalCreateBusinessPartnerLegalEntityDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
