/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import { SapIntegrationSapSyncStateDto } from '@api/sap-integration/sap-sync-state/index.js';
import { SapIntegrationFindSapSyncStateByIdHandler } from '@app/sap-integration/sap-sync-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-sync-state')
@Controller('sap-integration/sap-sync-state/find')
@Auth('sapIntegration.sapSyncState.get')
export class SapIntegrationFindSapSyncStateByIdController {
  constructor(private readonly handler: SapIntegrationFindSapSyncStateByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find sap-sync-state by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: SapIntegrationSapSyncStateDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
