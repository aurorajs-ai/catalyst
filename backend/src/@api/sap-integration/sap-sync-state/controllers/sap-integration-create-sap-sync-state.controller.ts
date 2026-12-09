/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import {
  SapIntegrationCreateSapSyncStateDto,
  SapIntegrationSapSyncStateDto,
} from '@api/sap-integration/sap-sync-state/index.js';
import { SapIntegrationCreateSapSyncStateHandler } from '@app/sap-integration/sap-sync-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-sync-state')
@Controller('sap-integration/sap-sync-state/create')
@Auth('sapIntegration.sapSyncState.create')
export class SapIntegrationCreateSapSyncStateController {
  constructor(private readonly handler: SapIntegrationCreateSapSyncStateHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create sap-sync-state' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: SapIntegrationSapSyncStateDto,
  })
  async main(
    @Body() payload: SapIntegrationCreateSapSyncStateDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
