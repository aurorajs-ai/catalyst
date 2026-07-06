/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderWatchlistItemDto } from '@api/gap-finder/watchlist-item';
import { GapFinderFindWatchlistItemHandler } from '@app/gap-finder/watchlist-item';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] watchlist-item')
@Controller('gap-finder/watchlist-item/find')
@Auth('gapFinder.watchlistItem.get')
export class GapFinderFindWatchlistItemController {
  constructor(private readonly handler: GapFinderFindWatchlistItemHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find watchlist-item according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: GapFinderWatchlistItemDto,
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
