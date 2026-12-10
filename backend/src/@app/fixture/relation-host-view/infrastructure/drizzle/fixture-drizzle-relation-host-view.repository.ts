/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import {
  FixtureCreateRelationHostViewInput,
  FixtureRelationHostView,
  FixtureUpdateRelationHostViewByIdInput,
  FixtureUpdateRelationHostViewsInput,
} from '@api/graphql.js';
import { fixtureRelationHostViewAsyncMultipleItemTable } from '@app/fixture/relation-host-view-async-multiple-item/infrastructure/drizzle/fixture-drizzle-relation-host-view-async-multiple-item.schema.js';
import { fixtureRelationHostViewGridMultipleItemTable } from '@app/fixture/relation-host-view-grid-multiple-item/infrastructure/drizzle/fixture-drizzle-relation-host-view-grid-multiple-item.schema.js';
import { fixtureRelationHostViewMultipleSearchItemTable } from '@app/fixture/relation-host-view-multiple-search-item/infrastructure/drizzle/fixture-drizzle-relation-host-view-multiple-search-item.schema.js';
import { fixtureRelationHostViewMultipleSelectItemTable } from '@app/fixture/relation-host-view-multiple-select-item/infrastructure/drizzle/fixture-drizzle-relation-host-view-multiple-select-item.schema.js';
import { fixtureRelationHostViewTable } from '@app/fixture/relation-host-view/infrastructure/drizzle/fixture-drizzle-relation-host-view.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  LiteralObject,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, inArray } from 'drizzle-orm';

@Injectable()
export class FixtureDrizzleRelationHostViewRepository extends DrizzleCatalystRepository<
  typeof fixtureRelationHostViewTable.$inferSelect,
  FixtureRelationHostView,
  FixtureCreateRelationHostViewInput,
  FixtureUpdateRelationHostViewByIdInput,
  FixtureUpdateRelationHostViewsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = fixtureRelationHostViewTable;
    this.queryKey = 'fixtureRelationHostView';
    this.aggregateName = 'FixtureRelationHostView';
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: FixtureCreateRelationHostViewInput,
    model: typeof fixtureRelationHostViewTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (
      Array.isArray(aggregate?.multipleSelectItemIds) &&
      aggregate.multipleSelectItemIds.length > 0
    ) {
      try {
        const connection = this.getConnection(createOptions);
        await connection.insert(fixtureRelationHostViewMultipleSelectItemTable).values(
          aggregate.multipleSelectItemIds.map((multipleSelectItemId: string) => ({
            multipleSelectItemId,
            relationHostViewId: model.id,
          })),
        );
      } catch (error) {
        console.error('[Error] FixtureDrizzleRelationHostViewRepository:', error);
        throw error;
      }
    }
    if (
      Array.isArray(aggregate?.multipleSearchItemIds) &&
      aggregate.multipleSearchItemIds.length > 0
    ) {
      try {
        const connection = this.getConnection(createOptions);
        await connection.insert(fixtureRelationHostViewMultipleSearchItemTable).values(
          aggregate.multipleSearchItemIds.map((multipleSearchItemId: string) => ({
            multipleSearchItemId,
            relationHostViewId: model.id,
          })),
        );
      } catch (error) {
        console.error('[Error] FixtureDrizzleRelationHostViewRepository:', error);
        throw error;
      }
    }
    if (
      Array.isArray(aggregate?.asyncMultipleItemIds) &&
      aggregate.asyncMultipleItemIds.length > 0
    ) {
      try {
        const connection = this.getConnection(createOptions);
        await connection.insert(fixtureRelationHostViewAsyncMultipleItemTable).values(
          aggregate.asyncMultipleItemIds.map((asyncMultipleItemId: string) => ({
            asyncMultipleItemId,
            relationHostViewId: model.id,
          })),
        );
      } catch (error) {
        console.error('[Error] FixtureDrizzleRelationHostViewRepository:', error);
        throw error;
      }
    }
    if (Array.isArray(aggregate?.gridMultipleItemIds) && aggregate.gridMultipleItemIds.length > 0) {
      try {
        const connection = this.getConnection(createOptions);
        await connection.insert(fixtureRelationHostViewGridMultipleItemTable).values(
          aggregate.gridMultipleItemIds.map((gridMultipleItemId: string) => ({
            gridMultipleItemId,
            relationHostViewId: model.id,
          })),
        );
      } catch (error) {
        console.error('[Error] FixtureDrizzleRelationHostViewRepository:', error);
        throw error;
      }
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: FixtureUpdateRelationHostViewByIdInput,
    model: typeof fixtureRelationHostViewTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.multipleSelectItemIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks =
          await connection.query.fixtureRelationHostViewMultipleSelectItem.findMany({
            where: { relationHostViewId: { eq: model.id } },
          });
        const existingIds = existingLinks.map(
          (link: LiteralObject) => link.multipleSelectItemId as string,
        );
        const nextIds = aggregate.multipleSelectItemIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection.insert(fixtureRelationHostViewMultipleSelectItemTable).values(
            idsToAdd.map((multipleSelectItemId: string) => ({
              multipleSelectItemId,
              relationHostViewId: model.id,
            })),
          );
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(fixtureRelationHostViewMultipleSelectItemTable)
            .where(
              and(
                eq(fixtureRelationHostViewMultipleSelectItemTable.relationHostViewId, model.id),
                inArray(
                  fixtureRelationHostViewMultipleSelectItemTable.multipleSelectItemId,
                  idsToRemove,
                ),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] FixtureDrizzleRelationHostViewRepository:', error);
        throw error;
      }
    }
    if (Array.isArray(aggregate?.multipleSearchItemIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks =
          await connection.query.fixtureRelationHostViewMultipleSearchItem.findMany({
            where: { relationHostViewId: { eq: model.id } },
          });
        const existingIds = existingLinks.map(
          (link: LiteralObject) => link.multipleSearchItemId as string,
        );
        const nextIds = aggregate.multipleSearchItemIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection.insert(fixtureRelationHostViewMultipleSearchItemTable).values(
            idsToAdd.map((multipleSearchItemId: string) => ({
              multipleSearchItemId,
              relationHostViewId: model.id,
            })),
          );
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(fixtureRelationHostViewMultipleSearchItemTable)
            .where(
              and(
                eq(fixtureRelationHostViewMultipleSearchItemTable.relationHostViewId, model.id),
                inArray(
                  fixtureRelationHostViewMultipleSearchItemTable.multipleSearchItemId,
                  idsToRemove,
                ),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] FixtureDrizzleRelationHostViewRepository:', error);
        throw error;
      }
    }
    if (Array.isArray(aggregate?.asyncMultipleItemIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks =
          await connection.query.fixtureRelationHostViewAsyncMultipleItem.findMany({
            where: { relationHostViewId: { eq: model.id } },
          });
        const existingIds = existingLinks.map(
          (link: LiteralObject) => link.asyncMultipleItemId as string,
        );
        const nextIds = aggregate.asyncMultipleItemIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection.insert(fixtureRelationHostViewAsyncMultipleItemTable).values(
            idsToAdd.map((asyncMultipleItemId: string) => ({
              asyncMultipleItemId,
              relationHostViewId: model.id,
            })),
          );
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(fixtureRelationHostViewAsyncMultipleItemTable)
            .where(
              and(
                eq(fixtureRelationHostViewAsyncMultipleItemTable.relationHostViewId, model.id),
                inArray(
                  fixtureRelationHostViewAsyncMultipleItemTable.asyncMultipleItemId,
                  idsToRemove,
                ),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] FixtureDrizzleRelationHostViewRepository:', error);
        throw error;
      }
    }
    if (Array.isArray(aggregate?.gridMultipleItemIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks =
          await connection.query.fixtureRelationHostViewGridMultipleItem.findMany({
            where: { relationHostViewId: { eq: model.id } },
          });
        const existingIds = existingLinks.map(
          (link: LiteralObject) => link.gridMultipleItemId as string,
        );
        const nextIds = aggregate.gridMultipleItemIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection.insert(fixtureRelationHostViewGridMultipleItemTable).values(
            idsToAdd.map((gridMultipleItemId: string) => ({
              gridMultipleItemId,
              relationHostViewId: model.id,
            })),
          );
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(fixtureRelationHostViewGridMultipleItemTable)
            .where(
              and(
                eq(fixtureRelationHostViewGridMultipleItemTable.relationHostViewId, model.id),
                inArray(
                  fixtureRelationHostViewGridMultipleItemTable.gridMultipleItemId,
                  idsToRemove,
                ),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] FixtureDrizzleRelationHostViewRepository:', error);
        throw error;
      }
    }
  }
}
