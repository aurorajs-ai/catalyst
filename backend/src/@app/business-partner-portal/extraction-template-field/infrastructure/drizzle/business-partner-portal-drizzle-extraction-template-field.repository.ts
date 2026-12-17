/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import {
  BusinessPartnerPortalCreateExtractionTemplateFieldInput,
  BusinessPartnerPortalExtractionTemplateField,
  BusinessPartnerPortalUpdateExtractionTemplateFieldByIdInput,
  BusinessPartnerPortalUpdateExtractionTemplateFieldsInput,
} from '@api/graphql.js';
import { businessPartnerPortalExtractionTemplateFieldTable } from '@app/business-partner-portal/extraction-template-field/infrastructure/drizzle/business-partner-portal-drizzle-extraction-template-field.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzleExtractionTemplateFieldRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalExtractionTemplateFieldTable.$inferSelect,
  BusinessPartnerPortalExtractionTemplateField,
  BusinessPartnerPortalCreateExtractionTemplateFieldInput,
  BusinessPartnerPortalUpdateExtractionTemplateFieldByIdInput,
  BusinessPartnerPortalUpdateExtractionTemplateFieldsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = businessPartnerPortalExtractionTemplateFieldTable;
    this.queryKey = 'businessPartnerPortalExtractionTemplateField';
    this.aggregateName = 'BusinessPartnerPortalExtractionTemplateField';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
