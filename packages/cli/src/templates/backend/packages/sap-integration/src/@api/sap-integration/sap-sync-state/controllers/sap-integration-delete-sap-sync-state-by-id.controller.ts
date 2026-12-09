/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import { SapIntegrationSapSyncStateDto } from '@api/sap-integration/sap-sync-state/index.js';
import { SapIntegrationDeleteSapSyncStateByIdHandler } from '@app/sap-integration/sap-sync-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-sync-state')
@Controller('sap-integration/sap-sync-state/delete')
@Auth('sapIntegration.sapSyncState.delete')
export class SapIntegrationDeleteSapSyncStateByIdController {
  constructor(private readonly handler: SapIntegrationDeleteSapSyncStateByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete sap-sync-state by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: SapIntegrationSapSyncStateDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
