/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import {
  GapFinderCreateDecisionInput,
  GapFinderDecision,
  GapFinderUpdateDecisionByIdInput,
  GapFinderUpdateDecisionsInput,
} from '@api/graphql';
import { gapFinderDecisionTable } from '@app/gap-finder/decision';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleDecisionRepository extends DrizzleCatalystRepository<
  typeof gapFinderDecisionTable.$inferSelect,
  GapFinderDecision,
  GapFinderCreateDecisionInput,
  GapFinderUpdateDecisionByIdInput,
  GapFinderUpdateDecisionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderDecisionTable;
    this.queryKey = 'gapFinderDecision';
    this.aggregateName = 'GapFinderDecision';
  }
}
