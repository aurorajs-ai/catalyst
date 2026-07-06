/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import {
  GapFinderCreateWatchlistItemDto,
  GapFinderWatchlistItemDto,
} from '@api/gap-finder/watchlist-item';
import { GapFinderCreateWatchlistItemsHandler } from '@app/gap-finder/watchlist-item';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] watchlist-item')
@Controller('gap-finder/watchlist-items/create')
@Auth('gapFinder.watchlistItem.create')
export class GapFinderCreateWatchlistItemsController {
  constructor(private readonly handler: GapFinderCreateWatchlistItemsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create watchlist-items in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [GapFinderWatchlistItemDto],
  })
  @ApiBody({ type: [GapFinderCreateWatchlistItemDto] })
  async main(
    @Body() payload: GapFinderCreateWatchlistItemDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
