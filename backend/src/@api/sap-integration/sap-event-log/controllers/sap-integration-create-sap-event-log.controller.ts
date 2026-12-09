/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import {
  SapIntegrationCreateSapEventLogDto,
  SapIntegrationSapEventLogDto,
} from '@api/sap-integration/sap-event-log/index.js';
import { SapIntegrationCreateSapEventLogHandler } from '@app/sap-integration/sap-event-log/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-event-log')
@Controller('sap-integration/sap-event-log/create')
@Auth('sapIntegration.sapEventLog.create')
export class SapIntegrationCreateSapEventLogController {
  constructor(private readonly handler: SapIntegrationCreateSapEventLogHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create sap-event-log' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: SapIntegrationSapEventLogDto,
  })
  async main(
    @Body() payload: SapIntegrationCreateSapEventLogDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
