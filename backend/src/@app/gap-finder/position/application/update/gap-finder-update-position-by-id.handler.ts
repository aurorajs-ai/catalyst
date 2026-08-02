/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderPosition, GapFinderUpdatePositionByIdInput } from '@api/graphql';
import {
  GapFinderFindPositionByIdService,
  GapFinderUpdatePositionByIdService,
} from '@app/gap-finder/position';
import { GapFinderPositionFieldSchema } from '@app/gap-finder/position/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdatePositionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdatePositionByIdService,
    private readonly findByIdService: GapFinderFindPositionByIdService,
  ) {}

  @EmitEvent('gapFinder.position.updated')
  @ApplySchema(GapFinderPositionFieldSchema)
  async main(
    payload: GapFinderUpdatePositionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderPosition> {
    const position = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!position) {
      throw new NotFoundException(`GapFinderPosition with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, position);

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
