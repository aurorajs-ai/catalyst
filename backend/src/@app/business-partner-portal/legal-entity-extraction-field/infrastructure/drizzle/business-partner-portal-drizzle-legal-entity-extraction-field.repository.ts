/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalCreateLegalEntityExtractionFieldInput,
  BusinessPartnerPortalLegalEntityExtractionField,
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdInput,
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldsInput,
} from '@api/graphql.js';
import { businessPartnerPortalLegalEntityExtractionFieldTable } from '@app/business-partner-portal/legal-entity-extraction-field/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity-extraction-field.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzleLegalEntityExtractionFieldRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalLegalEntityExtractionFieldTable.$inferSelect,
  BusinessPartnerPortalLegalEntityExtractionField,
  BusinessPartnerPortalCreateLegalEntityExtractionFieldInput,
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdInput,
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = businessPartnerPortalLegalEntityExtractionFieldTable;
    this.queryKey = 'businessPartnerPortalLegalEntityExtractionField';
    this.aggregateName = 'BusinessPartnerPortalLegalEntityExtractionField';
  }
}
