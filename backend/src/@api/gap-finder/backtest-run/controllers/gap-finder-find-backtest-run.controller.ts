/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderBacktestRunDto } from '@api/gap-finder/backtest-run';
import { GapFinderFindBacktestRunHandler } from '@app/gap-finder/backtest-run';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] backtest-run')
@Controller('gap-finder/backtest-run/find')
@Auth('gapFinder.backtestRun.get')
export class GapFinderFindBacktestRunController {
  constructor(private readonly handler: GapFinderFindBacktestRunHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find backtest-run according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: GapFinderBacktestRunDto,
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
