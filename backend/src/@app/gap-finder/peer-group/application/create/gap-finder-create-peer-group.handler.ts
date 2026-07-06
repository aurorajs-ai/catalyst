/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderCreatePeerGroupInput, GapFinderPeerGroup } from '@api/graphql';
import {
  GapFinderCreatePeerGroupService,
  GapFinderFindPeerGroupByIdService,
} from '@app/gap-finder/peer-group';
import { GapFinderPeerGroupFieldSchema } from '@app/gap-finder/peer-group/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreatePeerGroupHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreatePeerGroupService,
    private readonly findByIdService: GapFinderFindPeerGroupByIdService,
  ) {}

  @EmitEvent('gapFinder.peerGroup.created')
  @ApplySchema(GapFinderPeerGroupFieldSchema)
  async main(
    payload: GapFinderCreatePeerGroupInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderPeerGroup> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
