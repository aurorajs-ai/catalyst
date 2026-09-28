/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateTaxDto,
  BusinessPartnerPortalTaxDto,
} from '@api/business-partner-portal/tax/index.js';
import { BusinessPartnerPortalCreateTaxHandler } from '@app/business-partner-portal/tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] tax')
@Controller('business-partner-portal/tax/create')
@Auth('businessPartnerPortal.tax.create')
export class BusinessPartnerPortalCreateTaxController {
  constructor(private readonly handler: BusinessPartnerPortalCreateTaxHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create tax' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalTaxDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalCreateTaxDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
