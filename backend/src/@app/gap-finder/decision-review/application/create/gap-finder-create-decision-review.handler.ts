/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderCreateDecisionReviewInput, GapFinderDecisionReview } from '@api/graphql';
import {
  GapFinderCreateDecisionReviewService,
  GapFinderFindDecisionReviewByIdService,
} from '@app/gap-finder/decision-review';
import { GapFinderDecisionReviewFieldSchema } from '@app/gap-finder/decision-review/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateDecisionReviewHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateDecisionReviewService,
    private readonly findByIdService: GapFinderFindDecisionReviewByIdService,
  ) {}

  @EmitEvent('gapFinder.decisionReview.created')
  @ApplySchema(GapFinderDecisionReviewFieldSchema)
  async main(
    payload: GapFinderCreateDecisionReviewInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderDecisionReview> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
