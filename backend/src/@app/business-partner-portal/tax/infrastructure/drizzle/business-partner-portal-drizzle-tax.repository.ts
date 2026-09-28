/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateTaxInput,
  BusinessPartnerPortalTax,
  BusinessPartnerPortalUpdateTaxByIdInput,
  BusinessPartnerPortalUpdateTaxesInput,
} from '@api/graphql.js';
import { businessPartnerPortalTaxFiscalPositionTable } from '@app/business-partner-portal/tax-fiscal-position/index.js';
import { businessPartnerPortalTaxTable } from '@app/business-partner-portal/tax/infrastructure/drizzle/business-partner-portal-drizzle-tax.schema.js';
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
export class BusinessPartnerPortalDrizzleTaxRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalTaxTable.$inferSelect,
  BusinessPartnerPortalTax,
  BusinessPartnerPortalCreateTaxInput,
  BusinessPartnerPortalUpdateTaxByIdInput,
  BusinessPartnerPortalUpdateTaxesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = businessPartnerPortalTaxTable;
    this.queryKey = 'businessPartnerPortalTax';
    this.aggregateName = 'BusinessPartnerPortalTax';
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: BusinessPartnerPortalCreateTaxInput,
    model: typeof businessPartnerPortalTaxTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.fiscalPositionIds) && aggregate.fiscalPositionIds.length > 0) {
      try {
        const connection = this.getConnection(createOptions);
        await connection.insert(businessPartnerPortalTaxFiscalPositionTable).values(
          aggregate.fiscalPositionIds.map((fiscalPositionId: string) => ({
            fiscalPositionId,
            taxId: model.id,
          })),
        );
      } catch (error) {
        console.error('[Error] BusinessPartnerPortalDrizzleTaxRepository:', error);
        throw error;
      }
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: BusinessPartnerPortalUpdateTaxByIdInput,
    model: typeof businessPartnerPortalTaxTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.fiscalPositionIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks =
          await connection.query.businessPartnerPortalTaxFiscalPosition.findMany({
            where: { taxId: { eq: model.id } },
          });
        const existingIds = existingLinks.map(
          (link: LiteralObject) => link.fiscalPositionId as string,
        );
        const nextIds = aggregate.fiscalPositionIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection
            .insert(businessPartnerPortalTaxFiscalPositionTable)
            .values(
              idsToAdd.map((fiscalPositionId: string) => ({ fiscalPositionId, taxId: model.id })),
            );
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(businessPartnerPortalTaxFiscalPositionTable)
            .where(
              and(
                eq(businessPartnerPortalTaxFiscalPositionTable.taxId, model.id),
                inArray(businessPartnerPortalTaxFiscalPositionTable.fiscalPositionId, idsToRemove),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] BusinessPartnerPortalDrizzleTaxRepository:', error);
        throw error;
      }
    }
  }
}
