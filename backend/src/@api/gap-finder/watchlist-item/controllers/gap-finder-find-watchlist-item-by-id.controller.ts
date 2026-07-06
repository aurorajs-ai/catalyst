/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderWatchlistItemDto } from '@api/gap-finder/watchlist-item';
import { GapFinderFindWatchlistItemByIdHandler } from '@app/gap-finder/watchlist-item';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] watchlist-item')
@Controller('gap-finder/watchlist-item/find')
@Auth('gapFinder.watchlistItem.get')
export class GapFinderFindWatchlistItemByIdController {
  constructor(private readonly handler: GapFinderFindWatchlistItemByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find watchlist-item by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderWatchlistItemDto,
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
