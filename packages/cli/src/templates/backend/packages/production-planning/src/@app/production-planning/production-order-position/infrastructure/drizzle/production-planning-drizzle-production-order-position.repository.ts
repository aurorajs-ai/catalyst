/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import {
  ProductionPlanningCreateProductionOrderPositionInput,
  ProductionPlanningProductionOrderPosition,
  ProductionPlanningUpdateProductionOrderPositionByIdInput,
  ProductionPlanningUpdateProductionOrderPositionsInput,
} from '@api/graphql.js';
import { productionPlanningAccountProductionOrderPositionTable } from '@app/production-planning/account-production-order-position/infrastructure/drizzle/production-planning-drizzle-account-production-order-position.schema.js';
// Import por fichero hoja (NO el barrel del propio modulo): el barrel reexporta este
// repositorio y luego importa los servicios, asi que entrar al modulo por un servicio
// cierra un ciclo que deja el repositorio undefined en design:paramtypes y rompe la DI.
import { productionPlanningProductionOrderPositionTable } from '@app/production-planning/production-order-position/infrastructure/drizzle/production-planning-drizzle-production-order-position.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  LiteralObject,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, inArray, sql } from 'drizzle-orm';

/** Accumulator columns of a lot that a caller may move by a delta. */
export type ProductionPlanningPositionAccumulatorDeltas = Partial<
  Record<'totalDuration' | 'totalWeight' | 'totalProcessedWeight', number>
>;

@Injectable()
export class ProductionPlanningDrizzleProductionOrderPositionRepository extends DrizzleCatalystRepository<
  typeof productionPlanningProductionOrderPositionTable.$inferSelect,
  ProductionPlanningProductionOrderPosition,
  ProductionPlanningCreateProductionOrderPositionInput,
  ProductionPlanningUpdateProductionOrderPositionByIdInput,
  ProductionPlanningUpdateProductionOrderPositionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = productionPlanningProductionOrderPositionTable;
    this.queryKey = 'productionPlanningProductionOrderPosition';
    this.aggregateName = 'ProductionPlanningProductionOrderPosition';
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: ProductionPlanningCreateProductionOrderPositionInput,
    model: typeof productionPlanningProductionOrderPositionTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.accountIds) && aggregate.accountIds.length > 0) {
      try {
        const connection = this.getConnection(createOptions);
        await connection.insert(productionPlanningAccountProductionOrderPositionTable).values(
          aggregate.accountIds.map((accountId: string) => ({
            accountId,
            productionOrderPositionId: model.id,
          })),
        );
      } catch (error) {
        console.error('[Error] ProductionPlanningDrizzleProductionOrderPositionRepository:', error);
        throw error;
      }
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: ProductionPlanningUpdateProductionOrderPositionByIdInput,
    model: typeof productionPlanningProductionOrderPositionTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.accountIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks =
          await connection.query.productionPlanningAccountProductionOrderPosition.findMany({
            where: { productionOrderPositionId: { eq: model.id } },
          });
        const existingIds = existingLinks.map((link: LiteralObject) => link.accountId as string);
        const nextIds = aggregate.accountIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection.insert(productionPlanningAccountProductionOrderPositionTable).values(
            idsToAdd.map((accountId: string) => ({
              accountId,
              productionOrderPositionId: model.id,
            })),
          );
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(productionPlanningAccountProductionOrderPositionTable)
            .where(
              and(
                eq(
                  productionPlanningAccountProductionOrderPositionTable.productionOrderPositionId,
                  model.id,
                ),
                inArray(
                  productionPlanningAccountProductionOrderPositionTable.accountId,
                  idsToRemove,
                ),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] ProductionPlanningDrizzleProductionOrderPositionRepository:', error);
        throw error;
      }
    }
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
    deltas: ProductionPlanningPositionAccumulatorDeltas,
    options?: LiteralObject,
  ): Promise<void> {
    const table = productionPlanningProductionOrderPositionTable;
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
