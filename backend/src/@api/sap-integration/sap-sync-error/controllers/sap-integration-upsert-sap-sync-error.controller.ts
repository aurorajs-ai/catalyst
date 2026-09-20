/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
import {
  SapIntegrationSapSyncErrorDto,
  SapIntegrationUpdateSapSyncErrorByIdDto,
} from '@api/sap-integration/sap-sync-error/index.js';
import { SapIntegrationUpsertSapSyncErrorHandler } from '@app/sap-integration/sap-sync-error/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-sync-error')
@Controller('sap-integration/sap-sync-error/upsert')
@Auth('sapIntegration.sapSyncError.upsert')
export class SapIntegrationUpsertSapSyncErrorController {
  constructor(private readonly handler: SapIntegrationUpsertSapSyncErrorHandler) {}

  @Post()
  @ApiOperation({ summary: 'Upsert sap-sync-error' })
  @ApiCreatedResponse({
    description: 'The record has been successfully upserted.',
    type: SapIntegrationSapSyncErrorDto,
  })
  async main(
    @Body() payload: SapIntegrationUpdateSapSyncErrorByIdDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
