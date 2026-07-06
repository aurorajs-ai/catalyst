/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import {
  GapFinderCreateInvestmentIdeaInput,
  GapFinderInvestmentIdea,
  GapFinderUpdateInvestmentIdeaByIdInput,
  GapFinderUpdateInvestmentIdeasInput,
} from '@api/graphql';
import { gapFinderInvestmentIdeaTable } from '@app/gap-finder/investment-idea';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleInvestmentIdeaRepository extends DrizzleCatalystRepository<
  typeof gapFinderInvestmentIdeaTable.$inferSelect,
  GapFinderInvestmentIdea,
  GapFinderCreateInvestmentIdeaInput,
  GapFinderUpdateInvestmentIdeaByIdInput,
  GapFinderUpdateInvestmentIdeasInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderInvestmentIdeaTable;
    this.queryKey = 'gapFinderInvestmentIdea';
    this.aggregateName = 'GapFinderInvestmentIdea';
  }
}
