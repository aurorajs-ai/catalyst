/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderCreatePeerGroupInput } from '@api/graphql';
import { GapFinderCreatePeerGroupsService } from '@app/gap-finder/peer-group';
import { GapFinderPeerGroupFieldSchema } from '@app/gap-finder/peer-group/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreatePeerGroupsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreatePeerGroupsService,
  ) {}

  @EmitEvent('gapFinder.peerGroup.created', { returnInputPayload: true })
  @ApplySchema(GapFinderPeerGroupFieldSchema)
  async main(
    payload: GapFinderCreatePeerGroupInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
