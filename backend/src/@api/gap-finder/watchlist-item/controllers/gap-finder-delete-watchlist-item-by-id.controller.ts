/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderWatchlistItemDto } from '@api/gap-finder/watchlist-item';
import { GapFinderDeleteWatchlistItemByIdHandler } from '@app/gap-finder/watchlist-item';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] watchlist-item')
@Controller('gap-finder/watchlist-item/delete')
@Auth('gapFinder.watchlistItem.delete')
export class GapFinderDeleteWatchlistItemByIdController {
  constructor(private readonly handler: GapFinderDeleteWatchlistItemByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete watchlist-item by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderWatchlistItemDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
