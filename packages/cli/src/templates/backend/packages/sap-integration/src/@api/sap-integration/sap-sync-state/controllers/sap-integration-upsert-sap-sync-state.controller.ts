/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import {
  SapIntegrationSapSyncStateDto,
  SapIntegrationUpdateSapSyncStateByIdDto,
} from '@api/sap-integration/sap-sync-state/index.js';
import { SapIntegrationUpsertSapSyncStateHandler } from '@app/sap-integration/sap-sync-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-sync-state')
@Controller('sap-integration/sap-sync-state/upsert')
@Auth('sapIntegration.sapSyncState.upsert')
export class SapIntegrationUpsertSapSyncStateController {
  constructor(private readonly handler: SapIntegrationUpsertSapSyncStateHandler) {}

  @Post()
  @ApiOperation({ summary: 'Upsert sap-sync-state' })
  @ApiCreatedResponse({
    description: 'The record has been successfully upserted.',
    type: SapIntegrationSapSyncStateDto,
  })
  async main(
    @Body() payload: SapIntegrationUpdateSapSyncStateByIdDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
