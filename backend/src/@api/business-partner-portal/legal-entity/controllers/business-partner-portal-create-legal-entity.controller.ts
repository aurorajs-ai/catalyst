/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import {
  BusinessPartnerPortalCreateLegalEntityDto,
  BusinessPartnerPortalLegalEntityDto,
} from '@api/business-partner-portal/legal-entity/index.js';
import { BusinessPartnerPortalCreateLegalEntityHandler } from '@app/business-partner-portal/legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] legal-entity')
@Controller('business-partner-portal/legal-entity/create')
@Auth('businessPartnerPortal.legalEntity.create')
export class BusinessPartnerPortalCreateLegalEntityController {
  constructor(private readonly handler: BusinessPartnerPortalCreateLegalEntityHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create legal-entity' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalLegalEntityDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalCreateLegalEntityDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
