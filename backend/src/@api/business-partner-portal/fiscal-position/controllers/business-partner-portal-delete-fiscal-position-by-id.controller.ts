/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalFiscalPositionDto } from '@api/business-partner-portal/fiscal-position/index.js';
import { BusinessPartnerPortalDeleteFiscalPositionByIdHandler } from '@app/business-partner-portal/fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] fiscal-position')
@Controller('business-partner-portal/fiscal-position/delete')
@Auth('businessPartnerPortal.fiscalPosition.delete')
export class BusinessPartnerPortalDeleteFiscalPositionByIdController {
  constructor(private readonly handler: BusinessPartnerPortalDeleteFiscalPositionByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete fiscal-position by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BusinessPartnerPortalFiscalPositionDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
