/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { GapFinderSentimentSnapshotDto } from '@api/gap-finder/sentiment-snapshot';
import { GapFinderDeleteSentimentSnapshotsHandler } from '@app/gap-finder/sentiment-snapshot';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] sentiment-snapshot')
@Controller('gap-finder/sentiment-snapshots/delete')
@Auth('gapFinder.sentimentSnapshot.delete')
export class GapFinderDeleteSentimentSnapshotsController {
  constructor(private readonly handler: GapFinderDeleteSentimentSnapshotsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete sentiment-snapshots in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [GapFinderSentimentSnapshotDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
