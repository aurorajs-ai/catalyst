/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import {
  GapFinderUpdateWatchlistItemByIdDto,
  GapFinderWatchlistItemDto,
} from '@api/gap-finder/watchlist-item';
import { GapFinderUpdateWatchlistItemByIdHandler } from '@app/gap-finder/watchlist-item';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] watchlist-item')
@Controller('gap-finder/watchlist-item/update')
@Auth('gapFinder.watchlistItem.update')
export class GapFinderUpdateWatchlistItemByIdController {
  constructor(private readonly handler: GapFinderUpdateWatchlistItemByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update watchlist-item by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderWatchlistItemDto,
  })
  async main(
    @Body() payload: GapFinderUpdateWatchlistItemByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
