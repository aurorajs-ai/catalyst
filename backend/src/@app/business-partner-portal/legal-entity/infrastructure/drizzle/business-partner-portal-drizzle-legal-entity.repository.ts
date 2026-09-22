/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateLegalEntityInput,
  BusinessPartnerPortalLegalEntity,
  BusinessPartnerPortalUpdateLegalEntitiesInput,
  BusinessPartnerPortalUpdateLegalEntityByIdInput,
} from '@api/graphql.js';
import { businessPartnerPortalLegalEntityTable } from '@app/business-partner-portal/legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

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
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = businessPartnerPortalLegalEntityTable;
    this.queryKey = 'businessPartnerPortalLegalEntity';
    this.aggregateName = 'BusinessPartnerPortalLegalEntity';
  }
}
