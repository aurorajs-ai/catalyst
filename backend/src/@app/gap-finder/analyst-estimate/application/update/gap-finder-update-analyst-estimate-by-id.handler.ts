/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { GapFinderAnalystEstimate, GapFinderUpdateAnalystEstimateByIdInput } from '@api/graphql';
import {
  GapFinderFindAnalystEstimateByIdService,
  GapFinderUpdateAnalystEstimateByIdService,
} from '@app/gap-finder/analyst-estimate';
import { GapFinderAnalystEstimateFieldSchema } from '@app/gap-finder/analyst-estimate/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateAnalystEstimateByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateAnalystEstimateByIdService,
    private readonly findByIdService: GapFinderFindAnalystEstimateByIdService,
  ) {}

  @EmitEvent('gapFinder.analystEstimate.updated')
  @ApplySchema(GapFinderAnalystEstimateFieldSchema)
  async main(
    payload: GapFinderUpdateAnalystEstimateByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAnalystEstimate> {
    const analystEstimate = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!analystEstimate) {
      throw new NotFoundException(`GapFinderAnalystEstimate with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, analystEstimate);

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
