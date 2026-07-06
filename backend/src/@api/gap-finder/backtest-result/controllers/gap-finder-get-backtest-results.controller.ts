/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestResultDto } from '@api/gap-finder/backtest-result';
import { GapFinderGetBacktestResultsHandler } from '@app/gap-finder/backtest-result';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] backtest-result')
@Controller('gap-finder/backtest-results/get')
@Auth('gapFinder.backtestResult.get')
export class GapFinderGetBacktestResultsController {
  constructor(private readonly handler: GapFinderGetBacktestResultsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get backtest-results according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [GapFinderBacktestResultDto],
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
