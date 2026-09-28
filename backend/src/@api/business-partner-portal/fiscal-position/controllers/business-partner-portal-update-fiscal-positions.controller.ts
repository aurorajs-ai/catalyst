/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import {
  BusinessPartnerPortalFiscalPositionDto,
  BusinessPartnerPortalUpdateFiscalPositionsDto,
} from '@api/business-partner-portal/fiscal-position/index.js';
import { BusinessPartnerPortalUpdateFiscalPositionsHandler } from '@app/business-partner-portal/fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] fiscal-position')
@Controller('business-partner-portal/fiscal-positions/update')
@Auth('businessPartnerPortal.fiscalPosition.update')
export class BusinessPartnerPortalUpdateFiscalPositionsController {
  constructor(private readonly handler: BusinessPartnerPortalUpdateFiscalPositionsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update fiscal-positions' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalFiscalPositionDto,
  })
  async main(
    @Body('payload') payload: BusinessPartnerPortalUpdateFiscalPositionsDto,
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
