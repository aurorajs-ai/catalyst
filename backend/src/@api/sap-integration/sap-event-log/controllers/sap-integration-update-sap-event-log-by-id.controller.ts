/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import {
  SapIntegrationSapEventLogDto,
  SapIntegrationUpdateSapEventLogByIdDto,
} from '@api/sap-integration/sap-event-log/index.js';
import { SapIntegrationUpdateSapEventLogByIdHandler } from '@app/sap-integration/sap-event-log/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-event-log')
@Controller('sap-integration/sap-event-log/update')
@Auth('sapIntegration.sapEventLog.update')
export class SapIntegrationUpdateSapEventLogByIdController {
  constructor(private readonly handler: SapIntegrationUpdateSapEventLogByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update sap-event-log by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: SapIntegrationSapEventLogDto,
  })
  async main(
    @Body() payload: SapIntegrationUpdateSapEventLogByIdDto,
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
