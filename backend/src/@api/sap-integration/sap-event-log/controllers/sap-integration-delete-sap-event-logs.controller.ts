/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationSapEventLogDto } from '@api/sap-integration/sap-event-log/index.js';
import { SapIntegrationDeleteSapEventLogsHandler } from '@app/sap-integration/sap-event-log/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-event-log')
@Controller('sap-integration/sap-event-logs/delete')
@Auth('sapIntegration.sapEventLog.delete')
export class SapIntegrationDeleteSapEventLogsController {
  constructor(private readonly handler: SapIntegrationDeleteSapEventLogsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete sap-event-logs in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [SapIntegrationSapEventLogDto],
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
