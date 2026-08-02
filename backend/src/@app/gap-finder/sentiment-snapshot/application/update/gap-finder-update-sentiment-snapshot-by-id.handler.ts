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

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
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
