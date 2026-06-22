/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-state.aurora.yaml
 */
import { SapIntegrationPaginateSapSyncStatesHandler } from '@app/sap-integration/sap-sync-state';
import { Auth } from '@aurora/decorators';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[sap-integration] sap-sync-state')
@Controller('sap-integration/sap-sync-states/paginate')
@Auth('sapIntegration.sapSyncState.get')
export class SapIntegrationPaginateSapSyncStatesController {
  constructor(private readonly handler: SapIntegrationPaginateSapSyncStatesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate sap-sync-states' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
  @ApiQuery({ name: 'queryStatement', type: QueryStatement })
  @ApiQuery({ name: 'constraint', type: QueryStatement })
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
