/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import {
  GapFinderCreateDecisionReviewInput,
  GapFinderDecisionReview,
  GapFinderUpdateDecisionReviewByIdInput,
  GapFinderUpdateDecisionReviewsInput,
} from '@api/graphql';
import { gapFinderDecisionReviewTable } from '@app/gap-finder/decision-review';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleDecisionReviewRepository extends DrizzleCatalystRepository<
  typeof gapFinderDecisionReviewTable.$inferSelect,
  GapFinderDecisionReview,
  GapFinderCreateDecisionReviewInput,
  GapFinderUpdateDecisionReviewByIdInput,
  GapFinderUpdateDecisionReviewsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderDecisionReviewTable;
    this.queryKey = 'gapFinderDecisionReview';
    this.aggregateName = 'GapFinderDecisionReview';
  }
}
