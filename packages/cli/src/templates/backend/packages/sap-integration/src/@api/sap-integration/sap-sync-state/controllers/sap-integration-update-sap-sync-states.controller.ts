/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import {
  SapIntegrationSapSyncStateDto,
  SapIntegrationUpdateSapSyncStatesDto,
} from '@api/sap-integration/sap-sync-state/index.js';
import { SapIntegrationUpdateSapSyncStatesHandler } from '@app/sap-integration/sap-sync-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-sync-state')
@Controller('sap-integration/sap-sync-states/update')
@Auth('sapIntegration.sapSyncState.update')
export class SapIntegrationUpdateSapSyncStatesController {
  constructor(private readonly handler: SapIntegrationUpdateSapSyncStatesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update sap-sync-states' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: SapIntegrationSapSyncStateDto,
  })
  async main(
    @Body('payload') payload: SapIntegrationUpdateSapSyncStatesDto,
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
