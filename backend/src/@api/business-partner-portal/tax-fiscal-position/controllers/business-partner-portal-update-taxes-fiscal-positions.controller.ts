/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import {
  BusinessPartnerPortalTaxFiscalPositionDto,
  BusinessPartnerPortalUpdateTaxesFiscalPositionsDto,
} from '@api/business-partner-portal/tax-fiscal-position/index.js';
import { BusinessPartnerPortalUpdateTaxesFiscalPositionsHandler } from '@app/business-partner-portal/tax-fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] tax-fiscal-position')
@Controller('business-partner-portal/taxes-fiscal-positions/update')
@Auth('businessPartnerPortal.taxFiscalPosition.update')
export class BusinessPartnerPortalUpdateTaxesFiscalPositionsController {
  constructor(private readonly handler: BusinessPartnerPortalUpdateTaxesFiscalPositionsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update taxes-fiscal-positions' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalTaxFiscalPositionDto,
  })
  async main(
    @Body('payload') payload: BusinessPartnerPortalUpdateTaxesFiscalPositionsDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
