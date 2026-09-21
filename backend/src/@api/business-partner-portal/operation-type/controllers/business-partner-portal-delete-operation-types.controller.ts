/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import { BusinessPartnerPortalOperationTypeDto } from '@api/business-partner-portal/operation-type/index.js';
import { BusinessPartnerPortalDeleteOperationTypesHandler } from '@app/business-partner-portal/operation-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] operation-type')
@Controller('business-partner-portal/operation-types/delete')
@Auth('businessPartnerPortal.operationType.delete')
export class BusinessPartnerPortalDeleteOperationTypesController {
  constructor(private readonly handler: BusinessPartnerPortalDeleteOperationTypesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete operation-types in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [BusinessPartnerPortalOperationTypeDto],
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
