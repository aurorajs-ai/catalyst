/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { GapFinderSentimentSnapshot } from '@api/graphql';
import { GapFinderDrizzleSentimentSnapshotRepository } from '@app/gap-finder/sentiment-snapshot';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderGetSentimentSnapshotsService {
  constructor(private readonly repository: GapFinderDrizzleSentimentSnapshotRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderSentimentSnapshot[]> {
    return await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
