/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationSapEventLogDto } from '@api/sap-integration/sap-event-log/index.js';
import { SapIntegrationGetSapEventLogsHandler } from '@app/sap-integration/sap-event-log/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-event-log')
@Controller('sap-integration/sap-event-logs/get')
@Auth('sapIntegration.sapEventLog.get')
export class SapIntegrationGetSapEventLogsController {
  constructor(private readonly handler: SapIntegrationGetSapEventLogsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get sap-event-logs according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [SapIntegrationSapEventLogDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
