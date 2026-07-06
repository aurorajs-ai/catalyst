/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderDecisionReview } from '@api/graphql';
import { GapFinderFindDecisionReviewByIdService } from '@app/gap-finder/decision-review';
import { GapFinderDecisionReviewFieldSchema } from '@app/gap-finder/decision-review/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindDecisionReviewByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindDecisionReviewByIdService) {}

  @Format(GapFinderDecisionReviewFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderDecisionReview> {
    const decisionReview = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!decisionReview) {
      throw new NotFoundException(`GapFinderDecisionReview with id: ${id}, not found`);
    }

    return decisionReview;
  }
}
