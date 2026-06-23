/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
import { SapIntegrationSapSyncErrorDto } from '@api/sap-integration/sap-sync-error';
import { SapIntegrationDeleteSapSyncErrorsHandler } from '@app/sap-integration/sap-sync-error';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-sync-error')
@Controller('sap-integration/sap-sync-errors/delete')
@Auth('sapIntegration.sapSyncError.delete')
export class SapIntegrationDeleteSapSyncErrorsController {
  constructor(private readonly handler: SapIntegrationDeleteSapSyncErrorsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete sap-sync-errors in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [SapIntegrationSapSyncErrorDto],
  })
  @ApiBody({ type: QueryStatement })
  @ApiQuery({ name: 'query', type: QueryStatement })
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
