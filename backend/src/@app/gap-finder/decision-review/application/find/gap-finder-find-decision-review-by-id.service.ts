/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderDecisionReview } from '@api/graphql';
import { GapFinderDrizzleDecisionReviewRepository } from '@app/gap-finder/decision-review';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderFindDecisionReviewByIdService {
  constructor(private readonly repository: GapFinderDrizzleDecisionReviewRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderDecisionReview> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
