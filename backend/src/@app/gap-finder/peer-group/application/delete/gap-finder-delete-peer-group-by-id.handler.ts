/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderPeerGroup } from '@api/graphql';
import {
  GapFinderDeletePeerGroupByIdService,
  GapFinderFindPeerGroupByIdService,
} from '@app/gap-finder/peer-group';
import { GapFinderPeerGroupFieldSchema } from '@app/gap-finder/peer-group/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeletePeerGroupByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeletePeerGroupByIdService,
    private readonly findByIdService: GapFinderFindPeerGroupByIdService,
  ) {}

  @EmitEvent('gapFinder.peerGroup.deleted')
  @Format(GapFinderPeerGroupFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderPeerGroup> {
    const peerGroup = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!peerGroup) {
      throw new NotFoundException(`GapFinderPeerGroup with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return peerGroup;
  }
}
