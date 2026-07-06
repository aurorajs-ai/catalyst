/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { GapFinderSentimentSnapshotDto } from '@api/gap-finder/sentiment-snapshot';
import { GapFinderFindSentimentSnapshotByIdHandler } from '@app/gap-finder/sentiment-snapshot';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[gap-finder] sentiment-snapshot')
@Controller('gap-finder/sentiment-snapshot/find')
@Auth('gapFinder.sentimentSnapshot.get')
export class GapFinderFindSentimentSnapshotByIdController {
  constructor(private readonly handler: GapFinderFindSentimentSnapshotByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find sentiment-snapshot by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: GapFinderSentimentSnapshotDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
