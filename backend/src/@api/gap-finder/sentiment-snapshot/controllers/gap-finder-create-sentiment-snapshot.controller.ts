/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import {
  GapFinderCreateSentimentSnapshotDto,
  GapFinderSentimentSnapshotDto,
} from '@api/gap-finder/sentiment-snapshot';
import { GapFinderCreateSentimentSnapshotHandler } from '@app/gap-finder/sentiment-snapshot';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] sentiment-snapshot')
@Controller('gap-finder/sentiment-snapshot/create')
@Auth('gapFinder.sentimentSnapshot.create')
export class GapFinderCreateSentimentSnapshotController {
  constructor(private readonly handler: GapFinderCreateSentimentSnapshotHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create sentiment-snapshot' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: GapFinderSentimentSnapshotDto,
  })
  async main(
    @Body() payload: GapFinderCreateSentimentSnapshotDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
