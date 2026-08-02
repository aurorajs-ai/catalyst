/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import {
  GapFinderSentimentSnapshot,
  GapFinderUpdateSentimentSnapshotByIdInput,
} from '@api/graphql';
import {
  GapFinderFindSentimentSnapshotByIdService,
  GapFinderUpdateSentimentSnapshotByIdService,
} from '@app/gap-finder/sentiment-snapshot';
import { GapFinderSentimentSnapshotFieldSchema } from '@app/gap-finder/sentiment-snapshot/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateSentimentSnapshotByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateSentimentSnapshotByIdService,
    private readonly findByIdService: GapFinderFindSentimentSnapshotByIdService,
  ) {}

  @EmitEvent('gapFinder.sentimentSnapshot.updated')
  @ApplySchema(GapFinderSentimentSnapshotFieldSchema)
  async main(
    payload: GapFinderUpdateSentimentSnapshotByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderSentimentSnapshot> {
    const sentimentSnapshot = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!sentimentSnapshot) {
      throw new NotFoundException(`GapFinderSentimentSnapshot with id: ${payload.id}, not found`);
    }

    const dataToUpdate = Obj.diffAtomic(payload, sentimentSnapshot);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
