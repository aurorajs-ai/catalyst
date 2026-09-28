/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import {
  BusinessPartnerPortalTaxFiscalPositionDto,
  BusinessPartnerPortalUpdateTaxFiscalPositionByIdDto,
} from '@api/business-partner-portal/tax-fiscal-position/index.js';
import { BusinessPartnerPortalUpdateTaxFiscalPositionByIdHandler } from '@app/business-partner-portal/tax-fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] tax-fiscal-position')
@Controller('business-partner-portal/tax-fiscal-position/update')
@Auth('businessPartnerPortal.taxFiscalPosition.update')
export class BusinessPartnerPortalUpdateTaxFiscalPositionByIdController {
  constructor(private readonly handler: BusinessPartnerPortalUpdateTaxFiscalPositionByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update tax-fiscal-position by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalTaxFiscalPositionDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdateTaxFiscalPositionByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
