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
  AuditingSideEffectEvent,
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  LiteralObject,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, getColumns, inArray } from 'drizzle-orm';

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
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = fixtureRelationHostDialogTable;
    this.queryKey = 'fixtureRelationHostDialog';
    this.aggregateName = 'FixtureRelationHostDialog';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
    this.hasAuditedPivots = true;
  }

  private multipleSelectItemIdsPivotAudit() {
    return {
      aggregateName: 'FixtureRelationHostDialogMultipleSelectItem',
      columns: Object.keys(getColumns(fixtureRelationHostDialogMultipleSelectItemTable)),
      auditing: {
        writer: this.auditingWriter,
        excludedFields: [],
        maskedFields: [],
      },
    };
  }

  private multipleSearchItemIdsPivotAudit() {
    return {
      aggregateName: 'FixtureRelationHostDialogMultipleSearchItem',
      columns: Object.keys(getColumns(fixtureRelationHostDialogMultipleSearchItemTable)),
      auditing: {
        writer: this.auditingWriter,
        excludedFields: [],
        maskedFields: [],
      },
    };
  }

  private asyncMultipleItemIdsPivotAudit() {
    return {
      aggregateName: 'FixtureRelationHostDialogAsyncMultipleItem',
      columns: Object.keys(getColumns(fixtureRelationHostDialogAsyncMultipleItemTable)),
      auditing: {
        writer: this.auditingWriter,
        excludedFields: [],
        maskedFields: [],
      },
    };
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
      const connection = this.getConnection(createOptions);
      const links = aggregate.multipleSelectItemIds.map((multipleSelectItemId: string) => ({
        multipleSelectItemId,
        relationHostDialogId: model.id,
      }));
      await connection.insert(fixtureRelationHostDialogMultipleSelectItemTable).values(links);
      await this.recordPivotLinks(
        this.multipleSelectItemIdsPivotAudit(),
        AuditingSideEffectEvent.BULK_CREATED,
        links,
        createOptions,
      );
    }
    if (
      Array.isArray(aggregate?.multipleSearchItemIds) &&
      aggregate.multipleSearchItemIds.length > 0
    ) {
      const connection = this.getConnection(createOptions);
      const links = aggregate.multipleSearchItemIds.map((multipleSearchItemId: string) => ({
        multipleSearchItemId,
        relationHostDialogId: model.id,
      }));
      await connection.insert(fixtureRelationHostDialogMultipleSearchItemTable).values(links);
      await this.recordPivotLinks(
        this.multipleSearchItemIdsPivotAudit(),
        AuditingSideEffectEvent.BULK_CREATED,
        links,
        createOptions,
      );
    }
    if (
      Array.isArray(aggregate?.asyncMultipleItemIds) &&
      aggregate.asyncMultipleItemIds.length > 0
    ) {
      const connection = this.getConnection(createOptions);
      const links = aggregate.asyncMultipleItemIds.map((asyncMultipleItemId: string) => ({
        asyncMultipleItemId,
        relationHostDialogId: model.id,
      }));
      await connection.insert(fixtureRelationHostDialogAsyncMultipleItemTable).values(links);
      await this.recordPivotLinks(
        this.asyncMultipleItemIdsPivotAudit(),
        AuditingSideEffectEvent.BULK_CREATED,
        links,
        createOptions,
      );
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: FixtureUpdateRelationHostDialogByIdInput,
    model: typeof fixtureRelationHostDialogTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.multipleSelectItemIds)) {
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
        const links = idsToAdd.map((multipleSelectItemId: string) => ({
          multipleSelectItemId,
          relationHostDialogId: model.id,
        }));
        await connection.insert(fixtureRelationHostDialogMultipleSelectItemTable).values(links);
        await this.recordPivotLinks(
          this.multipleSelectItemIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_CREATED,
          links,
          updateByIdOptions,
        );
      }

      if (idsToRemove.length > 0) {
        const linksToRemove = existingLinks.filter((link: LiteralObject) =>
          idsToRemove.includes(link.multipleSelectItemId as string),
        );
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
        await this.recordPivotLinks(
          this.multipleSelectItemIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_DELETED,
          linksToRemove,
          updateByIdOptions,
        );
      }
    }
    if (Array.isArray(aggregate?.multipleSearchItemIds)) {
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
        const links = idsToAdd.map((multipleSearchItemId: string) => ({
          multipleSearchItemId,
          relationHostDialogId: model.id,
        }));
        await connection.insert(fixtureRelationHostDialogMultipleSearchItemTable).values(links);
        await this.recordPivotLinks(
          this.multipleSearchItemIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_CREATED,
          links,
          updateByIdOptions,
        );
      }

      if (idsToRemove.length > 0) {
        const linksToRemove = existingLinks.filter((link: LiteralObject) =>
          idsToRemove.includes(link.multipleSearchItemId as string),
        );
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
        await this.recordPivotLinks(
          this.multipleSearchItemIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_DELETED,
          linksToRemove,
          updateByIdOptions,
        );
      }
    }
    if (Array.isArray(aggregate?.asyncMultipleItemIds)) {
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
        const links = idsToAdd.map((asyncMultipleItemId: string) => ({
          asyncMultipleItemId,
          relationHostDialogId: model.id,
        }));
        await connection.insert(fixtureRelationHostDialogAsyncMultipleItemTable).values(links);
        await this.recordPivotLinks(
          this.asyncMultipleItemIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_CREATED,
          links,
          updateByIdOptions,
        );
      }

      if (idsToRemove.length > 0) {
        const linksToRemove = existingLinks.filter((link: LiteralObject) =>
          idsToRemove.includes(link.asyncMultipleItemId as string),
        );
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
        await this.recordPivotLinks(
          this.asyncMultipleItemIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_DELETED,
          linksToRemove,
          updateByIdOptions,
        );
      }
    }
  }

  // hook called before delete aggregates — records the links of audited pivots the delete cascades
  async deletingAggregateHook(
    readModels: () => Promise<(typeof fixtureRelationHostDialogTable.$inferSelect)[]>,
    deleteOptions?: LiteralObject,
  ): Promise<void> {
    const ids = (await readModels()).map((model) => model.id);
    if (ids.length === 0) return;
    const connection = this.getConnection(deleteOptions);
    const multipleSelectItemIdsLinks =
      await connection.query.fixtureRelationHostDialogMultipleSelectItem.findMany({
        where: { relationHostDialogId: { in: ids } },
      });
    await this.recordPivotLinks(
      this.multipleSelectItemIdsPivotAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      multipleSelectItemIdsLinks,
      deleteOptions,
    );
    const multipleSearchItemIdsLinks =
      await connection.query.fixtureRelationHostDialogMultipleSearchItem.findMany({
        where: { relationHostDialogId: { in: ids } },
      });
    await this.recordPivotLinks(
      this.multipleSearchItemIdsPivotAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      multipleSearchItemIdsLinks,
      deleteOptions,
    );
    const asyncMultipleItemIdsLinks =
      await connection.query.fixtureRelationHostDialogAsyncMultipleItem.findMany({
        where: { relationHostDialogId: { in: ids } },
      });
    await this.recordPivotLinks(
      this.asyncMultipleItemIdsPivotAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      asyncMultipleItemIdsLinks,
      deleteOptions,
    );
  }
}
