/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-state.aurora.yaml
 */
import { SapIntegrationSapSyncStateDto } from '@api/sap-integration/sap-sync-state';
import { SapIntegrationFindSapSyncStateHandler } from '@app/sap-integration/sap-sync-state';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-sync-state')
@Controller('sap-integration/sap-sync-state/find')
@Auth('sapIntegration.sapSyncState.get')
export class SapIntegrationFindSapSyncStateController {
  constructor(private readonly handler: SapIntegrationFindSapSyncStateHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find sap-sync-state according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: SapIntegrationSapSyncStateDto,
  })
  @ApiBody({ type: QueryStatement })
  @ApiQuery({ name: 'query', type: QueryStatement })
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
