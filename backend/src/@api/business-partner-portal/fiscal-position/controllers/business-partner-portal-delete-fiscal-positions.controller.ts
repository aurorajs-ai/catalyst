/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalFiscalPositionDto } from '@api/business-partner-portal/fiscal-position/index.js';
import { BusinessPartnerPortalDeleteFiscalPositionsHandler } from '@app/business-partner-portal/fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] fiscal-position')
@Controller('business-partner-portal/fiscal-positions/delete')
@Auth('businessPartnerPortal.fiscalPosition.delete')
export class BusinessPartnerPortalDeleteFiscalPositionsController {
  constructor(private readonly handler: BusinessPartnerPortalDeleteFiscalPositionsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete fiscal-positions in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [BusinessPartnerPortalFiscalPositionDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
