/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderBacktestRunDto } from '@api/gap-finder/backtest-run';
import { GapFinderGetBacktestRunsHandler } from '@app/gap-finder/backtest-run';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] backtest-run')
@Controller('gap-finder/backtest-runs/get')
@Auth('gapFinder.backtestRun.get')
export class GapFinderGetBacktestRunsController {
  constructor(private readonly handler: GapFinderGetBacktestRunsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get backtest-runs according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [GapFinderBacktestRunDto],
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
