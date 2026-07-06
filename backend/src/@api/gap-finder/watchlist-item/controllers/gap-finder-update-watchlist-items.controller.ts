/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import {
  GapFinderUpdateWatchlistItemsDto,
  GapFinderWatchlistItemDto,
} from '@api/gap-finder/watchlist-item';
import { GapFinderUpdateWatchlistItemsHandler } from '@app/gap-finder/watchlist-item';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] watchlist-item')
@Controller('gap-finder/watchlist-items/update')
@Auth('gapFinder.watchlistItem.update')
export class GapFinderUpdateWatchlistItemsController {
  constructor(private readonly handler: GapFinderUpdateWatchlistItemsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update watchlist-items' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderWatchlistItemDto,
  })
  async main(
    @Body('payload') payload: GapFinderUpdateWatchlistItemsDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
