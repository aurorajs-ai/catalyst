/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { GapFinderSentimentSnapshot } from '@api/graphql';
import {
  GapFinderDeleteSentimentSnapshotByIdService,
  GapFinderFindSentimentSnapshotByIdService,
} from '@app/gap-finder/sentiment-snapshot';
import { GapFinderSentimentSnapshotFieldSchema } from '@app/gap-finder/sentiment-snapshot/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteSentimentSnapshotByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteSentimentSnapshotByIdService,
    private readonly findByIdService: GapFinderFindSentimentSnapshotByIdService,
  ) {}

  @EmitEvent('gapFinder.sentimentSnapshot.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return sentimentSnapshot;
  }
}
