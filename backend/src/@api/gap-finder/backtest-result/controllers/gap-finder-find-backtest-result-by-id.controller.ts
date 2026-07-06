/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestResultDto } from '@api/gap-finder/backtest-result';
import { GapFinderFindBacktestResultByIdHandler } from '@app/gap-finder/backtest-result';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] backtest-result')
@Controller('gap-finder/backtest-result/find')
@Auth('gapFinder.backtestResult.get')
export class GapFinderFindBacktestResultByIdController {
  constructor(private readonly handler: GapFinderFindBacktestResultByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find backtest-result by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderBacktestResultDto,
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
