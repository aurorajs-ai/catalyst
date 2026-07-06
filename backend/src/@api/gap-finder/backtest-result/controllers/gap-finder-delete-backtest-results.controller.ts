/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestResultDto } from '@api/gap-finder/backtest-result';
import { GapFinderDeleteBacktestResultsHandler } from '@app/gap-finder/backtest-result';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] backtest-result')
@Controller('gap-finder/backtest-results/delete')
@Auth('gapFinder.backtestResult.delete')
export class GapFinderDeleteBacktestResultsController {
  constructor(private readonly handler: GapFinderDeleteBacktestResultsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete backtest-results in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [GapFinderBacktestResultDto],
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
