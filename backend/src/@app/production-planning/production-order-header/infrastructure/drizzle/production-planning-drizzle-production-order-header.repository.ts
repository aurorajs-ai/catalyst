/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.module.yaml
 */
import {
  ProductionPlanningCreateProductionOrderHeaderInput,
  ProductionPlanningProductionOrderHeader,
  ProductionPlanningUpdateProductionOrderHeaderByIdInput,
  ProductionPlanningUpdateProductionOrderHeadersInput,
} from '@api/graphql.js';
import { productionPlanningProductionOrderHeaderTable } from '@app/production-planning/production-order-header/infrastructure/drizzle/production-planning-drizzle-production-order-header.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  LiteralObject,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';

/** Accumulator columns of a campaign that a caller may move by a delta. */
export type ProductionPlanningHeaderAccumulatorDeltas = Partial<
  Record<'totalDuration' | 'totalWeight' | 'totalProcessedWeight', number>
>;

@Injectable()
export class ProductionPlanningDrizzleProductionOrderHeaderRepository extends DrizzleCatalystRepository<
  typeof productionPlanningProductionOrderHeaderTable.$inferSelect,
  ProductionPlanningProductionOrderHeader,
  ProductionPlanningCreateProductionOrderHeaderInput,
  ProductionPlanningUpdateProductionOrderHeaderByIdInput,
  ProductionPlanningUpdateProductionOrderHeadersInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = productionPlanningProductionOrderHeaderTable;
    this.queryKey = 'productionPlanningProductionOrderHeader';
    this.aggregateName = 'ProductionPlanningProductionOrderHeader';
  }

  // #region customizations
  /**
   * Adds each non-zero delta to its accumulator column in ONE atomic statement:
   * `SET col = COALESCE(col, 0) + :delta WHERE id = :id`. The accumulators are nullable, so the
   * COALESCE keeps `NULL + delta` from staying `NULL`. Joins `options.transaction` when given.
   * Zero or absent deltas are dropped; with nothing left no statement is issued.
   *
   * Manually maintained.
   */
  async incrementAccumulators(
    id: string,
    deltas: ProductionPlanningHeaderAccumulatorDeltas,
    options?: LiteralObject,
  ): Promise<void> {
    const table = productionPlanningProductionOrderHeaderTable;
    const set: Record<string, ReturnType<typeof sql>> = {};
    for (const column of ['totalDuration', 'totalWeight', 'totalProcessedWeight'] as const) {
      const delta = deltas[column];
      if (delta) set[column] = sql`coalesce(${table[column]}, 0) + ${delta}`;
    }
    if (Object.keys(set).length === 0) return;

    await this.getConnection(options).update(table).set(set).where(eq(table.id, id));
  }
  // #endregion
}
