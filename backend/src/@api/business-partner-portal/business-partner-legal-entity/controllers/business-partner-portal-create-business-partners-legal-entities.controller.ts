/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import {
  BusinessPartnerPortalBusinessPartnerLegalEntityDto,
  BusinessPartnerPortalCreateBusinessPartnerLegalEntityDto,
} from '@api/business-partner-portal/business-partner-legal-entity/index.js';
import { BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesHandler } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] business-partner-legal-entity')
@Controller('business-partner-portal/business-partners-legal-entities/create')
@Auth('businessPartnerPortal.businessPartnerLegalEntity.create')
export class BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesController {
  constructor(
    private readonly handler: BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesHandler,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create business-partners-legal-entities in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [BusinessPartnerPortalBusinessPartnerLegalEntityDto],
  })
  @ApiBody({ type: [BusinessPartnerPortalCreateBusinessPartnerLegalEntityDto] })
  async main(
    @Body() payload: BusinessPartnerPortalCreateBusinessPartnerLegalEntityDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
