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
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = fixtureRelationHostViewTable;
    this.queryKey = 'fixtureRelationHostView';
    this.aggregateName = 'FixtureRelationHostView';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
    this.hasAuditedPivots = true;
  }

  private multipleSelectItemIdsPivotAudit() {
    return {
      aggregateName: 'FixtureRelationHostViewMultipleSelectItem',
      columns: Object.keys(getColumns(fixtureRelationHostViewMultipleSelectItemTable)),
      auditing: {
        writer: this.auditingWriter,
        excludedFields: [],
        maskedFields: [],
      },
    };
  }

  private multipleSearchItemIdsPivotAudit() {
    return {
      aggregateName: 'FixtureRelationHostViewMultipleSearchItem',
      columns: Object.keys(getColumns(fixtureRelationHostViewMultipleSearchItemTable)),
      auditing: {
        writer: this.auditingWriter,
        excludedFields: [],
        maskedFields: [],
      },
    };
  }

  private asyncMultipleItemIdsPivotAudit() {
    return {
      aggregateName: 'FixtureRelationHostViewAsyncMultipleItem',
      columns: Object.keys(getColumns(fixtureRelationHostViewAsyncMultipleItemTable)),
      auditing: {
        writer: this.auditingWriter,
        excludedFields: [],
        maskedFields: [],
      },
    };
  }

  private gridMultipleItemIdsPivotAudit() {
    return {
      aggregateName: 'FixtureRelationHostViewGridMultipleItem',
      columns: Object.keys(getColumns(fixtureRelationHostViewGridMultipleItemTable)),
      auditing: {
        writer: this.auditingWriter,
        excludedFields: [],
        maskedFields: [],
      },
    };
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
      const connection = this.getConnection(createOptions);
      const links = aggregate.multipleSelectItemIds.map((multipleSelectItemId: string) => ({
        multipleSelectItemId,
        relationHostViewId: model.id,
      }));
      await connection.insert(fixtureRelationHostViewMultipleSelectItemTable).values(links);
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
        relationHostViewId: model.id,
      }));
      await connection.insert(fixtureRelationHostViewMultipleSearchItemTable).values(links);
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
        relationHostViewId: model.id,
      }));
      await connection.insert(fixtureRelationHostViewAsyncMultipleItemTable).values(links);
      await this.recordPivotLinks(
        this.asyncMultipleItemIdsPivotAudit(),
        AuditingSideEffectEvent.BULK_CREATED,
        links,
        createOptions,
      );
    }
    if (Array.isArray(aggregate?.gridMultipleItemIds) && aggregate.gridMultipleItemIds.length > 0) {
      const connection = this.getConnection(createOptions);
      const links = aggregate.gridMultipleItemIds.map((gridMultipleItemId: string) => ({
        gridMultipleItemId,
        relationHostViewId: model.id,
      }));
      await connection.insert(fixtureRelationHostViewGridMultipleItemTable).values(links);
      await this.recordPivotLinks(
        this.gridMultipleItemIdsPivotAudit(),
        AuditingSideEffectEvent.BULK_CREATED,
        links,
        createOptions,
      );
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: FixtureUpdateRelationHostViewByIdInput,
    model: typeof fixtureRelationHostViewTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.multipleSelectItemIds)) {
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
        const links = idsToAdd.map((multipleSelectItemId: string) => ({
          multipleSelectItemId,
          relationHostViewId: model.id,
        }));
        await connection.insert(fixtureRelationHostViewMultipleSelectItemTable).values(links);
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
        const links = idsToAdd.map((multipleSearchItemId: string) => ({
          multipleSearchItemId,
          relationHostViewId: model.id,
        }));
        await connection.insert(fixtureRelationHostViewMultipleSearchItemTable).values(links);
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
        const links = idsToAdd.map((asyncMultipleItemId: string) => ({
          asyncMultipleItemId,
          relationHostViewId: model.id,
        }));
        await connection.insert(fixtureRelationHostViewAsyncMultipleItemTable).values(links);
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
        await this.recordPivotLinks(
          this.asyncMultipleItemIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_DELETED,
          linksToRemove,
          updateByIdOptions,
        );
      }
    }
    if (Array.isArray(aggregate?.gridMultipleItemIds)) {
      const connection = this.getConnection(updateByIdOptions);
      const existingLinks = await connection.query.fixtureRelationHostViewGridMultipleItem.findMany(
        {
          where: { relationHostViewId: { eq: model.id } },
        },
      );
      const existingIds = existingLinks.map(
        (link: LiteralObject) => link.gridMultipleItemId as string,
      );
      const nextIds = aggregate.gridMultipleItemIds as string[];
      const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
      const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

      if (idsToAdd.length > 0) {
        const links = idsToAdd.map((gridMultipleItemId: string) => ({
          gridMultipleItemId,
          relationHostViewId: model.id,
        }));
        await connection.insert(fixtureRelationHostViewGridMultipleItemTable).values(links);
        await this.recordPivotLinks(
          this.gridMultipleItemIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_CREATED,
          links,
          updateByIdOptions,
        );
      }

      if (idsToRemove.length > 0) {
        const linksToRemove = existingLinks.filter((link: LiteralObject) =>
          idsToRemove.includes(link.gridMultipleItemId as string),
        );
        await connection
          .delete(fixtureRelationHostViewGridMultipleItemTable)
          .where(
            and(
              eq(fixtureRelationHostViewGridMultipleItemTable.relationHostViewId, model.id),
              inArray(fixtureRelationHostViewGridMultipleItemTable.gridMultipleItemId, idsToRemove),
            ),
          );
        await this.recordPivotLinks(
          this.gridMultipleItemIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_DELETED,
          linksToRemove,
          updateByIdOptions,
        );
      }
    }
  }

  // hook called before delete aggregates — records the links of audited pivots the delete cascades
  async deletingAggregateHook(
    readModels: () => Promise<(typeof fixtureRelationHostViewTable.$inferSelect)[]>,
    deleteOptions?: LiteralObject,
  ): Promise<void> {
    const ids = (await readModels()).map((model) => model.id);
    if (ids.length === 0) return;
    const connection = this.getConnection(deleteOptions);
    const multipleSelectItemIdsLinks =
      await connection.query.fixtureRelationHostViewMultipleSelectItem.findMany({
        where: { relationHostViewId: { in: ids } },
      });
    await this.recordPivotLinks(
      this.multipleSelectItemIdsPivotAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      multipleSelectItemIdsLinks,
      deleteOptions,
    );
    const multipleSearchItemIdsLinks =
      await connection.query.fixtureRelationHostViewMultipleSearchItem.findMany({
        where: { relationHostViewId: { in: ids } },
      });
    await this.recordPivotLinks(
      this.multipleSearchItemIdsPivotAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      multipleSearchItemIdsLinks,
      deleteOptions,
    );
    const asyncMultipleItemIdsLinks =
      await connection.query.fixtureRelationHostViewAsyncMultipleItem.findMany({
        where: { relationHostViewId: { in: ids } },
      });
    await this.recordPivotLinks(
      this.asyncMultipleItemIdsPivotAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      asyncMultipleItemIdsLinks,
      deleteOptions,
    );
    const gridMultipleItemIdsLinks =
      await connection.query.fixtureRelationHostViewGridMultipleItem.findMany({
        where: { relationHostViewId: { in: ids } },
      });
    await this.recordPivotLinks(
      this.gridMultipleItemIdsPivotAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      gridMultipleItemIdsLinks,
      deleteOptions,
    );
  }
}
