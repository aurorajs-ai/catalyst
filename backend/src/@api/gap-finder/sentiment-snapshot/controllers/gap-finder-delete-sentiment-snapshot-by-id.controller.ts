/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { GapFinderSentimentSnapshotDto } from '@api/gap-finder/sentiment-snapshot';
import { GapFinderDeleteSentimentSnapshotByIdHandler } from '@app/gap-finder/sentiment-snapshot';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] sentiment-snapshot')
@Controller('gap-finder/sentiment-snapshot/delete')
@Auth('gapFinder.sentimentSnapshot.delete')
export class GapFinderDeleteSentimentSnapshotByIdController {
  constructor(private readonly handler: GapFinderDeleteSentimentSnapshotByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete sentiment-snapshot by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: GapFinderSentimentSnapshotDto,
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
