/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import {
  BusinessPartnerPortalCreateLegalEntityInput,
  BusinessPartnerPortalLegalEntity,
  BusinessPartnerPortalUpdateLegalEntitiesInput,
  BusinessPartnerPortalUpdateLegalEntityByIdInput,
} from '@api/graphql.js';
import { businessPartnerPortalBusinessPartnerLegalEntityTable } from '@app/business-partner-portal/business-partner-legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-business-partner-legal-entity.schema.js';
import { businessPartnerPortalLegalEntityCustomFieldValueTable } from '@app/business-partner-portal/legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity-custom-field-value.schema.js';
import { businessPartnerPortalLegalEntityTable } from '@app/business-partner-portal/legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity.schema.js';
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
export class BusinessPartnerPortalDrizzleLegalEntityRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalLegalEntityTable.$inferSelect,
  BusinessPartnerPortalLegalEntity,
  BusinessPartnerPortalCreateLegalEntityInput,
  BusinessPartnerPortalUpdateLegalEntityByIdInput,
  BusinessPartnerPortalUpdateLegalEntitiesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = businessPartnerPortalLegalEntityTable;
    this.queryKey = 'businessPartnerPortalLegalEntity';
    this.aggregateName = 'BusinessPartnerPortalLegalEntity';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
    this.hasAuditedPivots = true;
  }

  private businessPartnerIdsPivotAudit() {
    return {
      aggregateName: 'BusinessPartnerPortalBusinessPartnerLegalEntity',
      columns: Object.keys(getColumns(businessPartnerPortalBusinessPartnerLegalEntityTable)),
      auditing: {
        writer: this.auditingWriter,
        excludedFields: [],
        maskedFields: [],
      },
    };
  }

  private customFieldValueAudit() {
    return {
      aggregateName: 'BusinessPartnerPortalLegalEntityCustomFieldValue',
      columns: Object.keys(getColumns(businessPartnerPortalLegalEntityCustomFieldValueTable)),
      auditing: {
        writer: this.auditingWriter,
        excludedFields: [],
        maskedFields: ['valueEncrypted'],
      },
    };
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: BusinessPartnerPortalCreateLegalEntityInput,
    model: typeof businessPartnerPortalLegalEntityTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.businessPartnerIds) && aggregate.businessPartnerIds.length > 0) {
      const connection = this.getConnection(createOptions);
      const links = aggregate.businessPartnerIds.map((businessPartnerId: string) => ({
        businessPartnerId,
        legalEntityId: model.id,
      }));
      await connection.insert(businessPartnerPortalBusinessPartnerLegalEntityTable).values(links);
      await this.recordPivotLinks(
        this.businessPartnerIdsPivotAudit(),
        AuditingSideEffectEvent.BULK_CREATED,
        links,
        createOptions,
      );
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: BusinessPartnerPortalUpdateLegalEntityByIdInput,
    model: typeof businessPartnerPortalLegalEntityTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.businessPartnerIds)) {
      const connection = this.getConnection(updateByIdOptions);
      const existingLinks =
        await connection.query.businessPartnerPortalBusinessPartnerLegalEntity.findMany({
          where: { legalEntityId: { eq: model.id } },
        });
      const existingIds = existingLinks.map(
        (link: LiteralObject) => link.businessPartnerId as string,
      );
      const nextIds = aggregate.businessPartnerIds as string[];
      const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
      const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

      if (idsToAdd.length > 0) {
        const links = idsToAdd.map((businessPartnerId: string) => ({
          businessPartnerId,
          legalEntityId: model.id,
        }));
        await connection.insert(businessPartnerPortalBusinessPartnerLegalEntityTable).values(links);
        await this.recordPivotLinks(
          this.businessPartnerIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_CREATED,
          links,
          updateByIdOptions,
        );
      }

      if (idsToRemove.length > 0) {
        const linksToRemove = existingLinks.filter((link: LiteralObject) =>
          idsToRemove.includes(link.businessPartnerId as string),
        );
        await connection
          .delete(businessPartnerPortalBusinessPartnerLegalEntityTable)
          .where(
            and(
              eq(businessPartnerPortalBusinessPartnerLegalEntityTable.legalEntityId, model.id),
              inArray(
                businessPartnerPortalBusinessPartnerLegalEntityTable.businessPartnerId,
                idsToRemove,
              ),
            ),
          );
        await this.recordPivotLinks(
          this.businessPartnerIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_DELETED,
          linksToRemove,
          updateByIdOptions,
        );
      }
    }
  }

  // hook called before delete aggregates — records the audited rows the delete cascades
  async deletingAggregateHook(
    readModels: () => Promise<(typeof businessPartnerPortalLegalEntityTable.$inferSelect)[]>,
    deleteOptions?: LiteralObject,
  ): Promise<void> {
    const ids = (await readModels()).map((model) => model.id);
    if (ids.length === 0) return;
    const connection = this.getConnection(deleteOptions);
    const businessPartnerIdsLinks =
      await connection.query.businessPartnerPortalBusinessPartnerLegalEntity.findMany({
        where: { legalEntityId: { in: ids } },
      });
    await this.recordPivotLinks(
      this.businessPartnerIdsPivotAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      businessPartnerIdsLinks,
      deleteOptions,
    );
    const customFieldValues =
      await connection.query.businessPartnerPortalLegalEntityCustomFieldValue.findMany({
        where: { legalEntityId: { in: ids } },
      });
    await this.recordPivotLinks(
      this.customFieldValueAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      customFieldValues,
      deleteOptions,
    );
  }
}
