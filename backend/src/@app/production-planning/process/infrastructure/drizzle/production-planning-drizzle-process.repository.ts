/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
import {
  ProductionPlanningCreateProcessInput,
  ProductionPlanningProcess,
  ProductionPlanningUpdateProcessByIdInput,
  ProductionPlanningUpdateProcessesInput,
} from '@api/graphql';
import { productionPlanningProcessTable } from '@app/production-planning/process/infrastructure/drizzle/production-planning-drizzle-process.schema';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningDrizzleProcessRepository extends DrizzleCatalystRepository<
  typeof productionPlanningProcessTable.$inferSelect,
  ProductionPlanningProcess,
  ProductionPlanningCreateProcessInput,
  ProductionPlanningUpdateProcessByIdInput,
  ProductionPlanningUpdateProcessesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = productionPlanningProcessTable;
    this.queryKey = 'productionPlanningProcess';
    this.aggregateName = 'ProductionPlanningProcess';
  }
}
