/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import {
  FixtureCreateRelationHostDialogInput,
  FixtureRelationHostDialog,
  FixtureUpdateRelationHostDialogByIdInput,
  FixtureUpdateRelationHostDialogsInput,
} from '@api/graphql.js';
import { fixtureRelationHostDialogAsyncMultipleItemTable } from '@app/fixture/relation-host-dialog-async-multiple-item/infrastructure/drizzle/fixture-drizzle-relation-host-dialog-async-multiple-item.schema.js';
import { fixtureRelationHostDialogMultipleSearchItemTable } from '@app/fixture/relation-host-dialog-multiple-search-item/infrastructure/drizzle/fixture-drizzle-relation-host-dialog-multiple-search-item.schema.js';
import { fixtureRelationHostDialogMultipleSelectItemTable } from '@app/fixture/relation-host-dialog-multiple-select-item/infrastructure/drizzle/fixture-drizzle-relation-host-dialog-multiple-select-item.schema.js';
import { fixtureRelationHostDialogTable } from '@app/fixture/relation-host-dialog/infrastructure/drizzle/fixture-drizzle-relation-host-dialog.schema.js';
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
export class FixtureDrizzleRelationHostDialogRepository extends DrizzleCatalystRepository<
  typeof fixtureRelationHostDialogTable.$inferSelect,
  FixtureRelationHostDialog,
  FixtureCreateRelationHostDialogInput,
  FixtureUpdateRelationHostDialogByIdInput,
  FixtureUpdateRelationHostDialogsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = fixtureRelationHostDialogTable;
    this.queryKey = 'fixtureRelationHostDialog';
    this.aggregateName = 'FixtureRelationHostDialog';
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: FixtureCreateRelationHostDialogInput,
    model: typeof fixtureRelationHostDialogTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (
      Array.isArray(aggregate?.multipleSelectItemIds) &&
      aggregate.multipleSelectItemIds.length > 0
    ) {
      try {
        const connection = this.getConnection(createOptions);
        await connection.insert(fixtureRelationHostDialogMultipleSelectItemTable).values(
          aggregate.multipleSelectItemIds.map((multipleSelectItemId: string) => ({
            multipleSelectItemId,
            relationHostDialogId: model.id,
          })),
        );
      } catch (error) {
        console.error('[Error] FixtureDrizzleRelationHostDialogRepository:', error);
        throw error;
      }
    }
    if (
      Array.isArray(aggregate?.multipleSearchItemIds) &&
      aggregate.multipleSearchItemIds.length > 0
    ) {
      try {
        const connection = this.getConnection(createOptions);
        await connection.insert(fixtureRelationHostDialogMultipleSearchItemTable).values(
          aggregate.multipleSearchItemIds.map((multipleSearchItemId: string) => ({
            multipleSearchItemId,
            relationHostDialogId: model.id,
          })),
        );
      } catch (error) {
        console.error('[Error] FixtureDrizzleRelationHostDialogRepository:', error);
        throw error;
      }
    }
    if (
      Array.isArray(aggregate?.asyncMultipleItemIds) &&
      aggregate.asyncMultipleItemIds.length > 0
    ) {
      try {
        const connection = this.getConnection(createOptions);
        await connection.insert(fixtureRelationHostDialogAsyncMultipleItemTable).values(
          aggregate.asyncMultipleItemIds.map((asyncMultipleItemId: string) => ({
            asyncMultipleItemId,
            relationHostDialogId: model.id,
          })),
        );
      } catch (error) {
        console.error('[Error] FixtureDrizzleRelationHostDialogRepository:', error);
        throw error;
      }
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: FixtureUpdateRelationHostDialogByIdInput,
    model: typeof fixtureRelationHostDialogTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.multipleSelectItemIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks =
          await connection.query.fixtureRelationHostDialogMultipleSelectItem.findMany({
            where: { relationHostDialogId: { eq: model.id } },
          });
        const existingIds = existingLinks.map(
          (link: LiteralObject) => link.multipleSelectItemId as string,
        );
        const nextIds = aggregate.multipleSelectItemIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection.insert(fixtureRelationHostDialogMultipleSelectItemTable).values(
            idsToAdd.map((multipleSelectItemId: string) => ({
              multipleSelectItemId,
              relationHostDialogId: model.id,
            })),
          );
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(fixtureRelationHostDialogMultipleSelectItemTable)
            .where(
              and(
                eq(fixtureRelationHostDialogMultipleSelectItemTable.relationHostDialogId, model.id),
                inArray(
                  fixtureRelationHostDialogMultipleSelectItemTable.multipleSelectItemId,
                  idsToRemove,
                ),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] FixtureDrizzleRelationHostDialogRepository:', error);
        throw error;
      }
    }
    if (Array.isArray(aggregate?.multipleSearchItemIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks =
          await connection.query.fixtureRelationHostDialogMultipleSearchItem.findMany({
            where: { relationHostDialogId: { eq: model.id } },
          });
        const existingIds = existingLinks.map(
          (link: LiteralObject) => link.multipleSearchItemId as string,
        );
        const nextIds = aggregate.multipleSearchItemIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection.insert(fixtureRelationHostDialogMultipleSearchItemTable).values(
            idsToAdd.map((multipleSearchItemId: string) => ({
              multipleSearchItemId,
              relationHostDialogId: model.id,
            })),
          );
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(fixtureRelationHostDialogMultipleSearchItemTable)
            .where(
              and(
                eq(fixtureRelationHostDialogMultipleSearchItemTable.relationHostDialogId, model.id),
                inArray(
                  fixtureRelationHostDialogMultipleSearchItemTable.multipleSearchItemId,
                  idsToRemove,
                ),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] FixtureDrizzleRelationHostDialogRepository:', error);
        throw error;
      }
    }
    if (Array.isArray(aggregate?.asyncMultipleItemIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks =
          await connection.query.fixtureRelationHostDialogAsyncMultipleItem.findMany({
            where: { relationHostDialogId: { eq: model.id } },
          });
        const existingIds = existingLinks.map(
          (link: LiteralObject) => link.asyncMultipleItemId as string,
        );
        const nextIds = aggregate.asyncMultipleItemIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection.insert(fixtureRelationHostDialogAsyncMultipleItemTable).values(
            idsToAdd.map((asyncMultipleItemId: string) => ({
              asyncMultipleItemId,
              relationHostDialogId: model.id,
            })),
          );
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(fixtureRelationHostDialogAsyncMultipleItemTable)
            .where(
              and(
                eq(fixtureRelationHostDialogAsyncMultipleItemTable.relationHostDialogId, model.id),
                inArray(
                  fixtureRelationHostDialogAsyncMultipleItemTable.asyncMultipleItemId,
                  idsToRemove,
                ),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] FixtureDrizzleRelationHostDialogRepository:', error);
        throw error;
      }
    }
  }
}
