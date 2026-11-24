/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import { SapIntegrationSapSyncStateDto } from '@api/sap-integration/sap-sync-state/index.js';
import { SapIntegrationGetSapSyncStatesHandler } from '@app/sap-integration/sap-sync-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-sync-state')
@Controller('sap-integration/sap-sync-states/get')
@Auth('sapIntegration.sapSyncState.get')
export class SapIntegrationGetSapSyncStatesController {
  constructor(private readonly handler: SapIntegrationGetSapSyncStatesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get sap-sync-states according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [SapIntegrationSapSyncStateDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
