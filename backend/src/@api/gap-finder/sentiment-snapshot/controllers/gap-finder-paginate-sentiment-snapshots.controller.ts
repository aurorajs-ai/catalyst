/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { GapFinderPaginateSentimentSnapshotsHandler } from '@app/gap-finder/sentiment-snapshot';
import { Auth } from '@aurora/decorators';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] sentiment-snapshot')
@Controller('gap-finder/sentiment-snapshots/paginate')
@Auth('gapFinder.sentimentSnapshot.get')
export class GapFinderPaginateSentimentSnapshotsController {
  constructor(private readonly handler: GapFinderPaginateSentimentSnapshotsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate sentiment-snapshots' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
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
