/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderWatchlistItemDto } from '@api/gap-finder/watchlist-item';
import { GapFinderGetWatchlistItemsHandler } from '@app/gap-finder/watchlist-item';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] watchlist-item')
@Controller('gap-finder/watchlist-items/get')
@Auth('gapFinder.watchlistItem.get')
export class GapFinderGetWatchlistItemsController {
  constructor(private readonly handler: GapFinderGetWatchlistItemsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get watchlist-items according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [GapFinderWatchlistItemDto],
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
