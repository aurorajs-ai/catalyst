/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import {
  BusinessPartnerPortalFiscalPositionDto,
  BusinessPartnerPortalUpdateFiscalPositionByIdDto,
} from '@api/business-partner-portal/fiscal-position/index.js';
import { BusinessPartnerPortalUpdateFiscalPositionByIdHandler } from '@app/business-partner-portal/fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] fiscal-position')
@Controller('business-partner-portal/fiscal-position/update')
@Auth('businessPartnerPortal.fiscalPosition.update')
export class BusinessPartnerPortalUpdateFiscalPositionByIdController {
  constructor(private readonly handler: BusinessPartnerPortalUpdateFiscalPositionByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update fiscal-position by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalFiscalPositionDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdateFiscalPositionByIdDto,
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
