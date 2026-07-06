/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderTickerHistoryDto } from '@api/gap-finder/ticker-history';
import { GapFinderGetTickerHistoriesHandler } from '@app/gap-finder/ticker-history';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ticker-history')
@Controller('gap-finder/ticker-histories/get')
@Auth('gapFinder.tickerHistory.get')
export class GapFinderGetTickerHistoriesController {
  constructor(private readonly handler: GapFinderGetTickerHistoriesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get ticker-histories according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [GapFinderTickerHistoryDto],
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
