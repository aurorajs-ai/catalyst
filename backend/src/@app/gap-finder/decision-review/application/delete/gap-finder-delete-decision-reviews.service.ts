/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderDrizzleDecisionReviewRepository } from '@app/gap-finder/decision-review';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteDecisionReviewsService {
  constructor(private readonly repository: GapFinderDrizzleDecisionReviewRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const decisionReviews = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (decisionReviews.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
