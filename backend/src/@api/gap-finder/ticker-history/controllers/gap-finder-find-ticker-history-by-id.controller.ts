/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderTickerHistoryDto } from '@api/gap-finder/ticker-history';
import { GapFinderFindTickerHistoryByIdHandler } from '@app/gap-finder/ticker-history';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] ticker-history')
@Controller('gap-finder/ticker-history/find')
@Auth('gapFinder.tickerHistory.get')
export class GapFinderFindTickerHistoryByIdController {
  constructor(private readonly handler: GapFinderFindTickerHistoryByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find ticker-history by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderTickerHistoryDto,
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
