/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner.module.yaml
 */
import {
  BusinessPartnerPortalBusinessPartner,
  BusinessPartnerPortalCreateBusinessPartnerInput,
  BusinessPartnerPortalUpdateBusinessPartnerByIdInput,
  BusinessPartnerPortalUpdateBusinessPartnersInput,
} from '@api/graphql.js';
import { businessPartnerPortalBusinessPartnerLegalEntityTable } from '@app/business-partner-portal/business-partner-legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-business-partner-legal-entity.schema.js';
import { businessPartnerPortalBusinessPartnerTable } from '@app/business-partner-portal/business-partner/infrastructure/drizzle/business-partner-portal-drizzle-business-partner.schema.js';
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
export class BusinessPartnerPortalDrizzleBusinessPartnerRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalBusinessPartnerTable.$inferSelect,
  BusinessPartnerPortalBusinessPartner,
  BusinessPartnerPortalCreateBusinessPartnerInput,
  BusinessPartnerPortalUpdateBusinessPartnerByIdInput,
  BusinessPartnerPortalUpdateBusinessPartnersInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = businessPartnerPortalBusinessPartnerTable;
    this.queryKey = 'businessPartnerPortalBusinessPartner';
    this.aggregateName = 'BusinessPartnerPortalBusinessPartner';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
    this.hasAuditedPivots = true;
  }

  private legalEntityIdsPivotAudit() {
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

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: BusinessPartnerPortalCreateBusinessPartnerInput,
    model: typeof businessPartnerPortalBusinessPartnerTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.legalEntityIds) && aggregate.legalEntityIds.length > 0) {
      const connection = this.getConnection(createOptions);
      const links = aggregate.legalEntityIds.map((legalEntityId: string) => ({
        legalEntityId,
        businessPartnerId: model.id,
      }));
      await connection.insert(businessPartnerPortalBusinessPartnerLegalEntityTable).values(links);
      await this.recordPivotLinks(
        this.legalEntityIdsPivotAudit(),
        AuditingSideEffectEvent.BULK_CREATED,
        links,
        createOptions,
      );
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: BusinessPartnerPortalUpdateBusinessPartnerByIdInput,
    model: typeof businessPartnerPortalBusinessPartnerTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.legalEntityIds)) {
      const connection = this.getConnection(updateByIdOptions);
      const existingLinks =
        await connection.query.businessPartnerPortalBusinessPartnerLegalEntity.findMany({
          where: { businessPartnerId: { eq: model.id } },
        });
      const existingIds = existingLinks.map((link: LiteralObject) => link.legalEntityId as string);
      const nextIds = aggregate.legalEntityIds as string[];
      const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
      const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

      if (idsToAdd.length > 0) {
        const links = idsToAdd.map((legalEntityId: string) => ({
          legalEntityId,
          businessPartnerId: model.id,
        }));
        await connection.insert(businessPartnerPortalBusinessPartnerLegalEntityTable).values(links);
        await this.recordPivotLinks(
          this.legalEntityIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_CREATED,
          links,
          updateByIdOptions,
        );
      }

      if (idsToRemove.length > 0) {
        const linksToRemove = existingLinks.filter((link: LiteralObject) =>
          idsToRemove.includes(link.legalEntityId as string),
        );
        await connection
          .delete(businessPartnerPortalBusinessPartnerLegalEntityTable)
          .where(
            and(
              eq(businessPartnerPortalBusinessPartnerLegalEntityTable.businessPartnerId, model.id),
              inArray(
                businessPartnerPortalBusinessPartnerLegalEntityTable.legalEntityId,
                idsToRemove,
              ),
            ),
          );
        await this.recordPivotLinks(
          this.legalEntityIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_DELETED,
          linksToRemove,
          updateByIdOptions,
        );
      }
    }
  }

  // hook called before delete aggregates — records the links of audited pivots the delete cascades
  async deletingAggregateHook(
    readModels: () => Promise<(typeof businessPartnerPortalBusinessPartnerTable.$inferSelect)[]>,
    deleteOptions?: LiteralObject,
  ): Promise<void> {
    const ids = (await readModels()).map((model) => model.id);
    if (ids.length === 0) return;
    const connection = this.getConnection(deleteOptions);
    const legalEntityIdsLinks =
      await connection.query.businessPartnerPortalBusinessPartnerLegalEntity.findMany({
        where: { businessPartnerId: { in: ids } },
      });
    await this.recordPivotLinks(
      this.legalEntityIdsPivotAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      legalEntityIdsLinks,
      deleteOptions,
    );
  }
}
