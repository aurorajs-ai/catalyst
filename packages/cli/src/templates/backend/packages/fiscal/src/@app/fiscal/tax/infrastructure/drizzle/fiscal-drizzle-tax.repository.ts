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
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = fiscalTaxTable;
    this.queryKey = 'fiscalTax';
    this.aggregateName = 'FiscalTax';
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: FiscalCreateTaxInput,
    model: typeof fiscalTaxTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.positionIds) && aggregate.positionIds.length > 0) {
      try {
        const connection = this.getConnection(createOptions);
        await connection
          .insert(fiscalTaxPositionTable)
          .values(
            aggregate.positionIds.map((positionId: string) => ({ positionId, taxId: model.id })),
          );
      } catch (error) {
        console.error('[Error] FiscalDrizzleTaxRepository:', error);
        throw error;
      }
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: FiscalUpdateTaxByIdInput,
    model: typeof fiscalTaxTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.positionIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks = await connection.query.fiscalTaxPosition.findMany({
          where: { taxId: { eq: model.id } },
        });
        const existingIds = existingLinks.map((link: LiteralObject) => link.positionId as string);
        const nextIds = aggregate.positionIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection
            .insert(fiscalTaxPositionTable)
            .values(idsToAdd.map((positionId: string) => ({ positionId, taxId: model.id })));
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(fiscalTaxPositionTable)
            .where(
              and(
                eq(fiscalTaxPositionTable.taxId, model.id),
                inArray(fiscalTaxPositionTable.positionId, idsToRemove),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] FiscalDrizzleTaxRepository:', error);
        throw error;
      }
    }
  }
}
