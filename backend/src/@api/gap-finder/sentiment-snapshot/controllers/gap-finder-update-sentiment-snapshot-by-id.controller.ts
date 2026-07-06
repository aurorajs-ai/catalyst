/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import {
  GapFinderSentimentSnapshotDto,
  GapFinderUpdateSentimentSnapshotByIdDto,
} from '@api/gap-finder/sentiment-snapshot';
import { GapFinderUpdateSentimentSnapshotByIdHandler } from '@app/gap-finder/sentiment-snapshot';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] sentiment-snapshot')
@Controller('gap-finder/sentiment-snapshot/update')
@Auth('gapFinder.sentimentSnapshot.update')
export class GapFinderUpdateSentimentSnapshotByIdController {
  constructor(private readonly handler: GapFinderUpdateSentimentSnapshotByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update sentiment-snapshot by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: GapFinderSentimentSnapshotDto,
  })
  async main(
    @Body() payload: GapFinderUpdateSentimentSnapshotByIdDto,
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
