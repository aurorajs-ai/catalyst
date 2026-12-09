/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import {
  SapIntegrationCreateSapSyncErrorDto,
  SapIntegrationSapSyncErrorDto,
} from '@api/sap-integration/sap-sync-error/index.js';
import { SapIntegrationCreateSapSyncErrorHandler } from '@app/sap-integration/sap-sync-error/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-sync-error')
@Controller('sap-integration/sap-sync-error/create')
@Auth('sapIntegration.sapSyncError.create')
export class SapIntegrationCreateSapSyncErrorController {
  constructor(private readonly handler: SapIntegrationCreateSapSyncErrorHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create sap-sync-error' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: SapIntegrationSapSyncErrorDto,
  })
  async main(
    @Body() payload: SapIntegrationCreateSapSyncErrorDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
