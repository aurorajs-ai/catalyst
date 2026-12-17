/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import {
  FiscalCreateTaxInput,
  FiscalTax,
  FiscalUpdateTaxByIdInput,
  FiscalUpdateTaxesInput,
} from '@api/graphql.js';
import { fiscalTaxPositionTable } from '@app/fiscal/tax-position/infrastructure/drizzle/fiscal-drizzle-tax-position.schema.js';
import { fiscalTaxTable } from '@app/fiscal/tax/infrastructure/drizzle/fiscal-drizzle-tax.schema.js';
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
export class FiscalDrizzleTaxRepository extends DrizzleCatalystRepository<
  typeof fiscalTaxTable.$inferSelect,
  FiscalTax,
  FiscalCreateTaxInput,
  FiscalUpdateTaxByIdInput,
  FiscalUpdateTaxesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = fiscalTaxTable;
    this.queryKey = 'fiscalTax';
    this.aggregateName = 'FiscalTax';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
    this.hasAuditedPivots = true;
  }

  private positionIdsPivotAudit() {
    return {
      aggregateName: 'FiscalTaxPosition',
      columns: Object.keys(getColumns(fiscalTaxPositionTable)),
      auditing: {
        writer: this.auditingWriter,
        excludedFields: [],
        maskedFields: [],
      },
    };
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: FiscalCreateTaxInput,
    model: typeof fiscalTaxTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.positionIds) && aggregate.positionIds.length > 0) {
      const connection = this.getConnection(createOptions);
      const links = aggregate.positionIds.map((positionId: string) => ({
        positionId,
        taxId: model.id,
      }));
      await connection.insert(fiscalTaxPositionTable).values(links);
      await this.recordPivotLinks(
        this.positionIdsPivotAudit(),
        AuditingSideEffectEvent.BULK_CREATED,
        links,
        createOptions,
      );
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: FiscalUpdateTaxByIdInput,
    model: typeof fiscalTaxTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.positionIds)) {
      const connection = this.getConnection(updateByIdOptions);
      const existingLinks = await connection.query.fiscalTaxPosition.findMany({
        where: { taxId: { eq: model.id } },
      });
      const existingIds = existingLinks.map((link: LiteralObject) => link.positionId as string);
      const nextIds = aggregate.positionIds as string[];
      const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
      const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

      if (idsToAdd.length > 0) {
        const links = idsToAdd.map((positionId: string) => ({ positionId, taxId: model.id }));
        await connection.insert(fiscalTaxPositionTable).values(links);
        await this.recordPivotLinks(
          this.positionIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_CREATED,
          links,
          updateByIdOptions,
        );
      }

      if (idsToRemove.length > 0) {
        const linksToRemove = existingLinks.filter((link: LiteralObject) =>
          idsToRemove.includes(link.positionId as string),
        );
        await connection
          .delete(fiscalTaxPositionTable)
          .where(
            and(
              eq(fiscalTaxPositionTable.taxId, model.id),
              inArray(fiscalTaxPositionTable.positionId, idsToRemove),
            ),
          );
        await this.recordPivotLinks(
          this.positionIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_DELETED,
          linksToRemove,
          updateByIdOptions,
        );
      }
    }
  }

  // hook called before delete aggregates — records the links of audited pivots the delete cascades
  async deletingAggregateHook(
    readModels: () => Promise<(typeof fiscalTaxTable.$inferSelect)[]>,
    deleteOptions?: LiteralObject,
  ): Promise<void> {
    const ids = (await readModels()).map((model) => model.id);
    if (ids.length === 0) return;
    const connection = this.getConnection(deleteOptions);
    const positionIdsLinks = await connection.query.fiscalTaxPosition.findMany({
      where: { taxId: { in: ids } },
    });
    await this.recordPivotLinks(
      this.positionIdsPivotAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      positionIdsLinks,
      deleteOptions,
    );
  }
}
