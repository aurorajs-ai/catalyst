/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { GapFinderSentimentSnapshot } from '@api/graphql';
import { GapFinderDrizzleSentimentSnapshotRepository } from '@app/gap-finder/sentiment-snapshot';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderFindSentimentSnapshotByIdService {
  constructor(private readonly repository: GapFinderDrizzleSentimentSnapshotRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderSentimentSnapshot> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
