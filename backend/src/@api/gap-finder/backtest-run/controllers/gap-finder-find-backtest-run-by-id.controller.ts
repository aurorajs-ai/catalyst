/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderBacktestRunDto } from '@api/gap-finder/backtest-run';
import { GapFinderFindBacktestRunByIdHandler } from '@app/gap-finder/backtest-run';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] backtest-run')
@Controller('gap-finder/backtest-run/find')
@Auth('gapFinder.backtestRun.get')
export class GapFinderFindBacktestRunByIdController {
  constructor(private readonly handler: GapFinderFindBacktestRunByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find backtest-run by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderBacktestRunDto,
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
