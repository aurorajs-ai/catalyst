/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import {
  BusinessPartnerPortalCreateLegalEntityContactInput,
  BusinessPartnerPortalLegalEntityContact,
  BusinessPartnerPortalUpdateLegalEntityContactByIdInput,
  BusinessPartnerPortalUpdateLegalEntityContactsInput,
} from '@api/graphql.js';
import { businessPartnerPortalLegalEntityContactTable } from '@app/business-partner-portal/legal-entity-contact/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity-contact.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzleLegalEntityContactRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalLegalEntityContactTable.$inferSelect,
  BusinessPartnerPortalLegalEntityContact,
  BusinessPartnerPortalCreateLegalEntityContactInput,
  BusinessPartnerPortalUpdateLegalEntityContactByIdInput,
  BusinessPartnerPortalUpdateLegalEntityContactsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = businessPartnerPortalLegalEntityContactTable;
    this.queryKey = 'businessPartnerPortalLegalEntityContact';
    this.aggregateName = 'BusinessPartnerPortalLegalEntityContact';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
