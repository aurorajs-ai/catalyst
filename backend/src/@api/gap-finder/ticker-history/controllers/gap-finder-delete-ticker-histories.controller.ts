/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderTickerHistoryDto } from '@api/gap-finder/ticker-history';
import { GapFinderDeleteTickerHistoriesHandler } from '@app/gap-finder/ticker-history';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ticker-history')
@Controller('gap-finder/ticker-histories/delete')
@Auth('gapFinder.tickerHistory.delete')
export class GapFinderDeleteTickerHistoriesController {
  constructor(private readonly handler: GapFinderDeleteTickerHistoriesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete ticker-histories in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [GapFinderTickerHistoryDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
