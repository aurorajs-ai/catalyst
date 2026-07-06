/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderDecisionReview } from '@api/graphql';
import {
  GapFinderDeleteDecisionReviewsService,
  GapFinderGetDecisionReviewsService,
} from '@app/gap-finder/decision-review';
import { GapFinderDecisionReviewFieldSchema } from '@app/gap-finder/decision-review/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteDecisionReviewsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: GapFinderDeleteDecisionReviewsService,
    private readonly getService: GapFinderGetDecisionReviewsService,
  ) {}

  @EmitEvent('gapFinder.decisionReview.deleted')
  @Format(GapFinderDecisionReviewFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderDecisionReview[]> {
    const decisionReviews = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return decisionReviews;
  }
}
