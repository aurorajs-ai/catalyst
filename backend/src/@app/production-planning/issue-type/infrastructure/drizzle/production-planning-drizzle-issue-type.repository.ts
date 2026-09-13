/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/issue-type.aurora.yaml
 */
import {
  ProductionPlanningCreateIssueTypeInput,
  ProductionPlanningIssueType,
  ProductionPlanningUpdateIssueTypeByIdInput,
  ProductionPlanningUpdateIssueTypesInput,
} from '@api/graphql';
import { productionPlanningIssueTypeTable } from '@app/production-planning/issue-type/infrastructure/drizzle/production-planning-drizzle-issue-type.schema';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningDrizzleIssueTypeRepository extends DrizzleCatalystRepository<
  typeof productionPlanningIssueTypeTable.$inferSelect,
  ProductionPlanningIssueType,
  ProductionPlanningCreateIssueTypeInput,
  ProductionPlanningUpdateIssueTypeByIdInput,
  ProductionPlanningUpdateIssueTypesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = productionPlanningIssueTypeTable;
    this.queryKey = 'productionPlanningIssueType';
    this.aggregateName = 'ProductionPlanningIssueType';
  }
}
