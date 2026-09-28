/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateTaxFiscalPositionDto,
  BusinessPartnerPortalTaxFiscalPositionDto,
} from '@api/business-partner-portal/tax-fiscal-position/index.js';
import { BusinessPartnerPortalCreateTaxesFiscalPositionsHandler } from '@app/business-partner-portal/tax-fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] tax-fiscal-position')
@Controller('business-partner-portal/taxes-fiscal-positions/create')
@Auth('businessPartnerPortal.taxFiscalPosition.create')
export class BusinessPartnerPortalCreateTaxesFiscalPositionsController {
  constructor(private readonly handler: BusinessPartnerPortalCreateTaxesFiscalPositionsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create taxes-fiscal-positions in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [BusinessPartnerPortalTaxFiscalPositionDto],
  })
  @ApiBody({ type: [BusinessPartnerPortalCreateTaxFiscalPositionDto] })
  async main(
    @Body() payload: BusinessPartnerPortalCreateTaxFiscalPositionDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
