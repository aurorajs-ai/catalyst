/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderDrizzleDecisionReviewRepository } from '@app/gap-finder/decision-review';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteDecisionReviewByIdService {
  constructor(private readonly repository: GapFinderDrizzleDecisionReviewRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const decisionReview = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(decisionReview.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
