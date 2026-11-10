/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import {
  ProductionPlanningCreateProductionOrderPositionEventInput,
  ProductionPlanningProductionOrderPositionEvent,
  ProductionPlanningUpdateProductionOrderPositionEventByIdInput,
  ProductionPlanningUpdateProductionOrderPositionEventsInput,
} from '@api/graphql.js';
import { productionPlanningProductionOrderPositionEventTable } from '@app/production-planning/production-order-position-event/infrastructure/drizzle/production-planning-drizzle-production-order-position-event.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  LiteralObject,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';

@Injectable()
export class ProductionPlanningDrizzleProductionOrderPositionEventRepository extends DrizzleCatalystRepository<
  typeof productionPlanningProductionOrderPositionEventTable.$inferSelect,
  ProductionPlanningProductionOrderPositionEvent,
  ProductionPlanningCreateProductionOrderPositionEventInput,
  ProductionPlanningUpdateProductionOrderPositionEventByIdInput,
  ProductionPlanningUpdateProductionOrderPositionEventsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = productionPlanningProductionOrderPositionEventTable;
    this.queryKey = 'productionPlanningProductionOrderPositionEvent';
    this.aggregateName = 'ProductionPlanningProductionOrderPositionEvent';
  }

  // #region customizations
  /**
   * Reads one event by id with `SELECT ... FOR UPDATE`, so a concurrent edit of the same event
   * waits until the caller's transaction ends. Pass `options.transaction`: outside a transaction
   * the lock is released as soon as the statement returns. Filters by id only. Returns
   * `undefined` when the row does not exist.
   *
   * Manually maintained.
   */
  async findByIdForUpdate(
    id: string,
    options?: LiteralObject,
  ): Promise<typeof productionPlanningProductionOrderPositionEventTable.$inferSelect | undefined> {
    const [row] = await this.getConnection(options)
      .select()
      .from(productionPlanningProductionOrderPositionEventTable)
      .where(eq(productionPlanningProductionOrderPositionEventTable.id, id))
      .for('update');
    return row;
  }
  // #endregion
}
