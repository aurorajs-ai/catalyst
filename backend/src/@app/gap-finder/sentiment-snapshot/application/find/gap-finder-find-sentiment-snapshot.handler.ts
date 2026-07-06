/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { GapFinderSentimentSnapshot } from '@api/graphql';
import { GapFinderFindSentimentSnapshotService } from '@app/gap-finder/sentiment-snapshot';
import { GapFinderSentimentSnapshotFieldSchema } from '@app/gap-finder/sentiment-snapshot/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindSentimentSnapshotHandler {
  constructor(private readonly findService: GapFinderFindSentimentSnapshotService) {}

  @Format(GapFinderSentimentSnapshotFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderSentimentSnapshot> {
    const sentimentSnapshot = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!sentimentSnapshot) {
      throw new NotFoundException(`GapFinderSentimentSnapshot not found`);
    }

    return sentimentSnapshot;
  }
}
