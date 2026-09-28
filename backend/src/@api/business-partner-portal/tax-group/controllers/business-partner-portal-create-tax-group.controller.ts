/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateTaxGroupDto,
  BusinessPartnerPortalTaxGroupDto,
} from '@api/business-partner-portal/tax-group/index.js';
import { BusinessPartnerPortalCreateTaxGroupHandler } from '@app/business-partner-portal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] tax-group')
@Controller('business-partner-portal/tax-group/create')
@Auth('businessPartnerPortal.taxGroup.create')
export class BusinessPartnerPortalCreateTaxGroupController {
  constructor(private readonly handler: BusinessPartnerPortalCreateTaxGroupHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create tax-group' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalTaxGroupDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalCreateTaxGroupDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
