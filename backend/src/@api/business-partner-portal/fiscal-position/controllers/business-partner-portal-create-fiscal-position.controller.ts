/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateFiscalPositionDto,
  BusinessPartnerPortalFiscalPositionDto,
} from '@api/business-partner-portal/fiscal-position/index.js';
import { BusinessPartnerPortalCreateFiscalPositionHandler } from '@app/business-partner-portal/fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] fiscal-position')
@Controller('business-partner-portal/fiscal-position/create')
@Auth('businessPartnerPortal.fiscalPosition.create')
export class BusinessPartnerPortalCreateFiscalPositionController {
  constructor(private readonly handler: BusinessPartnerPortalCreateFiscalPositionHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create fiscal-position' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalFiscalPositionDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalCreateFiscalPositionDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
