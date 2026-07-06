/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { GapFinderSentimentSnapshotDto } from '@api/gap-finder/sentiment-snapshot';
import { GapFinderFindSentimentSnapshotHandler } from '@app/gap-finder/sentiment-snapshot';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] sentiment-snapshot')
@Controller('gap-finder/sentiment-snapshot/find')
@Auth('gapFinder.sentimentSnapshot.get')
export class GapFinderFindSentimentSnapshotController {
  constructor(private readonly handler: GapFinderFindSentimentSnapshotHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find sentiment-snapshot according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: GapFinderSentimentSnapshotDto,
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
