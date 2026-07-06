/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestResultDto } from '@api/gap-finder/backtest-result';
import { GapFinderFindBacktestResultHandler } from '@app/gap-finder/backtest-result';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] backtest-result')
@Controller('gap-finder/backtest-result/find')
@Auth('gapFinder.backtestResult.get')
export class GapFinderFindBacktestResultController {
  constructor(private readonly handler: GapFinderFindBacktestResultHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find backtest-result according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: GapFinderBacktestResultDto,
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
