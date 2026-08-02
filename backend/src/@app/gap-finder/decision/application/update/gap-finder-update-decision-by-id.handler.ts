/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { GapFinderDecision, GapFinderUpdateDecisionByIdInput } from '@api/graphql';
import {
  GapFinderFindDecisionByIdService,
  GapFinderUpdateDecisionByIdService,
} from '@app/gap-finder/decision';
import { GapFinderDecisionFieldSchema } from '@app/gap-finder/decision/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateDecisionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateDecisionByIdService,
    private readonly findByIdService: GapFinderFindDecisionByIdService,
  ) {}

  @EmitEvent('gapFinder.decision.updated')
  @ApplySchema(GapFinderDecisionFieldSchema)
  async main(
    payload: GapFinderUpdateDecisionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderDecision> {
    const decision = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!decision) {
      throw new NotFoundException(`GapFinderDecision with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, decision);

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
