/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { GapFinderSentimentSnapshotDto } from '@api/gap-finder/sentiment-snapshot';
import { GapFinderGetSentimentSnapshotsHandler } from '@app/gap-finder/sentiment-snapshot';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] sentiment-snapshot')
@Controller('gap-finder/sentiment-snapshots/get')
@Auth('gapFinder.sentimentSnapshot.get')
export class GapFinderGetSentimentSnapshotsController {
  constructor(private readonly handler: GapFinderGetSentimentSnapshotsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get sentiment-snapshots according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [GapFinderSentimentSnapshotDto],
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
