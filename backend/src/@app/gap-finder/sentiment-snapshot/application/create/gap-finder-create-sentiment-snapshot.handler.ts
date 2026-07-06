/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { GapFinderCreateSentimentSnapshotInput, GapFinderSentimentSnapshot } from '@api/graphql';
import {
  GapFinderCreateSentimentSnapshotService,
  GapFinderFindSentimentSnapshotByIdService,
} from '@app/gap-finder/sentiment-snapshot';
import { GapFinderSentimentSnapshotFieldSchema } from '@app/gap-finder/sentiment-snapshot/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateSentimentSnapshotHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateSentimentSnapshotService,
    private readonly findByIdService: GapFinderFindSentimentSnapshotByIdService,
  ) {}

  @EmitEvent('gapFinder.sentimentSnapshot.created')
  @ApplySchema(GapFinderSentimentSnapshotFieldSchema)
  async main(
    payload: GapFinderCreateSentimentSnapshotInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderSentimentSnapshot> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
