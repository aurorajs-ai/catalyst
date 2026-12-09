/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationSapEventLogDto } from '@api/sap-integration/sap-event-log/index.js';
import { SapIntegrationFindSapEventLogHandler } from '@app/sap-integration/sap-event-log/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-event-log')
@Controller('sap-integration/sap-event-log/find')
@Auth('sapIntegration.sapEventLog.get')
export class SapIntegrationFindSapEventLogController {
  constructor(private readonly handler: SapIntegrationFindSapEventLogHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find sap-event-log according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: SapIntegrationSapEventLogDto,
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
