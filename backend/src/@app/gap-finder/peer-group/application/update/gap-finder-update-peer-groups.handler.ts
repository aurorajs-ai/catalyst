/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderPeerGroup, GapFinderUpdatePeerGroupsInput } from '@api/graphql';
import {
  GapFinderGetPeerGroupsService,
  GapFinderUpdatePeerGroupsService,
} from '@app/gap-finder/peer-group';
import { GapFinderPeerGroupFieldSchema } from '@app/gap-finder/peer-group/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdatePeerGroupsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: GapFinderUpdatePeerGroupsService,
    private readonly getService: GapFinderGetPeerGroupsService,
  ) {}

  @EmitEvent('gapFinder.peerGroup.updated')
  @ApplySchema(GapFinderPeerGroupFieldSchema)
  async main(
    payload: GapFinderUpdatePeerGroupsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderPeerGroup[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
