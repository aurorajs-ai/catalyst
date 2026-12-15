/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalCreateExtractionFieldInput,
  BusinessPartnerPortalExtractionField,
  BusinessPartnerPortalUpdateExtractionFieldByIdInput,
  BusinessPartnerPortalUpdateExtractionFieldsInput,
} from '@api/graphql.js';
import { businessPartnerPortalExtractionFieldTable } from '@app/business-partner-portal/extraction-field/infrastructure/drizzle/business-partner-portal-drizzle-extraction-field.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzleExtractionFieldRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalExtractionFieldTable.$inferSelect,
  BusinessPartnerPortalExtractionField,
  BusinessPartnerPortalCreateExtractionFieldInput,
  BusinessPartnerPortalUpdateExtractionFieldByIdInput,
  BusinessPartnerPortalUpdateExtractionFieldsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = businessPartnerPortalExtractionFieldTable;
    this.queryKey = 'businessPartnerPortalExtractionField';
    this.aggregateName = 'BusinessPartnerPortalExtractionField';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
