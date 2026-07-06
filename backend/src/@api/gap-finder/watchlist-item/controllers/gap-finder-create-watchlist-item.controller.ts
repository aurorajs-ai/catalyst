/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import {
  GapFinderCreateWatchlistItemDto,
  GapFinderWatchlistItemDto,
} from '@api/gap-finder/watchlist-item';
import { GapFinderCreateWatchlistItemHandler } from '@app/gap-finder/watchlist-item';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] watchlist-item')
@Controller('gap-finder/watchlist-item/create')
@Auth('gapFinder.watchlistItem.create')
export class GapFinderCreateWatchlistItemController {
  constructor(private readonly handler: GapFinderCreateWatchlistItemHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create watchlist-item' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderWatchlistItemDto,
  })
  async main(
    @Body() payload: GapFinderCreateWatchlistItemDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
