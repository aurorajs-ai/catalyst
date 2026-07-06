/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { GapFinderSentimentSnapshot } from '@api/graphql';
import { GapFinderFindSentimentSnapshotByIdService } from '@app/gap-finder/sentiment-snapshot';
import { GapFinderSentimentSnapshotFieldSchema } from '@app/gap-finder/sentiment-snapshot/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindSentimentSnapshotByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindSentimentSnapshotByIdService) {}

  @Format(GapFinderSentimentSnapshotFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderSentimentSnapshot> {
    const sentimentSnapshot = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!sentimentSnapshot) {
      throw new NotFoundException(`GapFinderSentimentSnapshot with id: ${id}, not found`);
    }

    return sentimentSnapshot;
  }
}
