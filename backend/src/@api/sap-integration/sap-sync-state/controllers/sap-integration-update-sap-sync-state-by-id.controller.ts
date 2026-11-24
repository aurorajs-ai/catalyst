/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import {
  SapIntegrationSapSyncStateDto,
  SapIntegrationUpdateSapSyncStateByIdDto,
} from '@api/sap-integration/sap-sync-state/index.js';
import { SapIntegrationUpdateSapSyncStateByIdHandler } from '@app/sap-integration/sap-sync-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-sync-state')
@Controller('sap-integration/sap-sync-state/update')
@Auth('sapIntegration.sapSyncState.update')
export class SapIntegrationUpdateSapSyncStateByIdController {
  constructor(private readonly handler: SapIntegrationUpdateSapSyncStateByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update sap-sync-state by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: SapIntegrationSapSyncStateDto,
  })
  async main(
    @Body() payload: SapIntegrationUpdateSapSyncStateByIdDto,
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
