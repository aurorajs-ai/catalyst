/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import {
  SapIntegrationSapEventLogDto,
  SapIntegrationUpdateSapEventLogByIdDto,
} from '@api/sap-integration/sap-event-log/index.js';
import { SapIntegrationUpsertSapEventLogHandler } from '@app/sap-integration/sap-event-log/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-event-log')
@Controller('sap-integration/sap-event-log/upsert')
@Auth('sapIntegration.sapEventLog.upsert')
export class SapIntegrationUpsertSapEventLogController {
  constructor(private readonly handler: SapIntegrationUpsertSapEventLogHandler) {}

  @Post()
  @ApiOperation({ summary: 'Upsert sap-event-log' })
  @ApiCreatedResponse({
    description: 'The record has been successfully upserted.',
    type: SapIntegrationSapEventLogDto,
  })
  async main(
    @Body() payload: SapIntegrationUpdateSapEventLogByIdDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
