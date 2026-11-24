/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalCreatePartnerExtractionFieldInput,
  BusinessPartnerPortalPartnerExtractionField,
  BusinessPartnerPortalUpdatePartnerExtractionFieldByIdInput,
  BusinessPartnerPortalUpdatePartnerExtractionFieldsInput,
} from '@api/graphql.js';
import { businessPartnerPortalPartnerExtractionFieldTable } from '@app/business-partner-portal/partner-extraction-field/infrastructure/drizzle/business-partner-portal-drizzle-partner-extraction-field.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzlePartnerExtractionFieldRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalPartnerExtractionFieldTable.$inferSelect,
  BusinessPartnerPortalPartnerExtractionField,
  BusinessPartnerPortalCreatePartnerExtractionFieldInput,
  BusinessPartnerPortalUpdatePartnerExtractionFieldByIdInput,
  BusinessPartnerPortalUpdatePartnerExtractionFieldsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = businessPartnerPortalPartnerExtractionFieldTable;
    this.queryKey = 'businessPartnerPortalPartnerExtractionField';
    this.aggregateName = 'BusinessPartnerPortalPartnerExtractionField';
  }
}
