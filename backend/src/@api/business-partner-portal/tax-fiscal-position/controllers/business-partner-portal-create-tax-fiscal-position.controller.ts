/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateTaxFiscalPositionDto,
  BusinessPartnerPortalTaxFiscalPositionDto,
} from '@api/business-partner-portal/tax-fiscal-position/index.js';
import { BusinessPartnerPortalCreateTaxFiscalPositionHandler } from '@app/business-partner-portal/tax-fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] tax-fiscal-position')
@Controller('business-partner-portal/tax-fiscal-position/create')
@Auth('businessPartnerPortal.taxFiscalPosition.create')
export class BusinessPartnerPortalCreateTaxFiscalPositionController {
  constructor(private readonly handler: BusinessPartnerPortalCreateTaxFiscalPositionHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create tax-fiscal-position' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalTaxFiscalPositionDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalCreateTaxFiscalPositionDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
