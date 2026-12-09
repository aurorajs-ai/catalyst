/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import {
  SapIntegrationSapEventLogDto,
  SapIntegrationUpdateSapEventLogsDto,
} from '@api/sap-integration/sap-event-log/index.js';
import { SapIntegrationUpdateSapEventLogsHandler } from '@app/sap-integration/sap-event-log/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-event-log')
@Controller('sap-integration/sap-event-logs/update')
@Auth('sapIntegration.sapEventLog.update')
export class SapIntegrationUpdateSapEventLogsController {
  constructor(private readonly handler: SapIntegrationUpdateSapEventLogsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update sap-event-logs' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: SapIntegrationSapEventLogDto,
  })
  async main(
    @Body('payload') payload: SapIntegrationUpdateSapEventLogsDto,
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
