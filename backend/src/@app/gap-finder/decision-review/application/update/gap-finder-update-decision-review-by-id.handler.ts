/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderDecisionReview, GapFinderUpdateDecisionReviewByIdInput } from '@api/graphql';
import {
  GapFinderFindDecisionReviewByIdService,
  GapFinderUpdateDecisionReviewByIdService,
} from '@app/gap-finder/decision-review';
import { GapFinderDecisionReviewFieldSchema } from '@app/gap-finder/decision-review/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateDecisionReviewByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateDecisionReviewByIdService,
    private readonly findByIdService: GapFinderFindDecisionReviewByIdService,
  ) {}

  @EmitEvent('gapFinder.decisionReview.updated')
  @ApplySchema(GapFinderDecisionReviewFieldSchema)
  async main(
    payload: GapFinderUpdateDecisionReviewByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderDecisionReview> {
    const decisionReview = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!decisionReview) {
      throw new NotFoundException(`GapFinderDecisionReview with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, decisionReview);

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
