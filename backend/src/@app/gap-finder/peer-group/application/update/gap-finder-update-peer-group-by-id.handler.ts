/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { GapFinderPeerGroup, GapFinderUpdatePeerGroupByIdInput } from '@api/graphql';
import {
  GapFinderFindPeerGroupByIdService,
  GapFinderUpdatePeerGroupByIdService,
} from '@app/gap-finder/peer-group';
import { GapFinderPeerGroupFieldSchema } from '@app/gap-finder/peer-group/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdatePeerGroupByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdatePeerGroupByIdService,
    private readonly findByIdService: GapFinderFindPeerGroupByIdService,
  ) {}

  @EmitEvent('gapFinder.peerGroup.updated')
  @ApplySchema(GapFinderPeerGroupFieldSchema)
  async main(
    payload: GapFinderUpdatePeerGroupByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderPeerGroup> {
    const peerGroup = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!peerGroup) {
      throw new NotFoundException(`GapFinderPeerGroup with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, peerGroup);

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
