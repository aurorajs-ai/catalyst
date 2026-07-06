/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderDecisionReview } from '@api/graphql';
import { GapFinderFindDecisionReviewService } from '@app/gap-finder/decision-review';
import { GapFinderDecisionReviewFieldSchema } from '@app/gap-finder/decision-review/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindDecisionReviewHandler {
  constructor(private readonly findService: GapFinderFindDecisionReviewService) {}

  @Format(GapFinderDecisionReviewFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderDecisionReview> {
    const decisionReview = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!decisionReview) {
      throw new NotFoundException(`GapFinderDecisionReview not found`);
    }

    return decisionReview;
  }
}
