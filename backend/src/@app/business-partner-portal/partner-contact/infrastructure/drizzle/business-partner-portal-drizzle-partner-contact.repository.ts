/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
import {
  BusinessPartnerPortalCreatePartnerContactInput,
  BusinessPartnerPortalPartnerContact,
  BusinessPartnerPortalUpdatePartnerContactByIdInput,
  BusinessPartnerPortalUpdatePartnerContactsInput,
} from '@api/graphql.js';
import { businessPartnerPortalPartnerContactTable } from '@app/business-partner-portal/partner-contact/infrastructure/drizzle/business-partner-portal-drizzle-partner-contact.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzlePartnerContactRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalPartnerContactTable.$inferSelect,
  BusinessPartnerPortalPartnerContact,
  BusinessPartnerPortalCreatePartnerContactInput,
  BusinessPartnerPortalUpdatePartnerContactByIdInput,
  BusinessPartnerPortalUpdatePartnerContactsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = businessPartnerPortalPartnerContactTable;
    this.queryKey = 'businessPartnerPortalPartnerContact';
    this.aggregateName = 'BusinessPartnerPortalPartnerContact';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
