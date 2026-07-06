/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { GapFinderCreateDecisionReviewInput } from '@api/graphql';
import { GapFinderDrizzleDecisionReviewRepository } from '@app/gap-finder/decision-review';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderCreateDecisionReviewService {
  constructor(private readonly repository: GapFinderDrizzleDecisionReviewRepository) {}

  async main(
    payload: GapFinderCreateDecisionReviewInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
