/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import {
  BusinessPartnerPortalCreateSupplierDocumentInput,
  BusinessPartnerPortalSupplierDocument,
  BusinessPartnerPortalUpdateSupplierDocumentByIdInput,
  BusinessPartnerPortalUpdateSupplierDocumentsInput,
} from '@api/graphql.js';
import { businessPartnerPortalSupplierDocumentTable } from '@app/business-partner-portal/supplier-document/infrastructure/drizzle/business-partner-portal-drizzle-supplier-document.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzleSupplierDocumentRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalSupplierDocumentTable.$inferSelect,
  BusinessPartnerPortalSupplierDocument,
  BusinessPartnerPortalCreateSupplierDocumentInput,
  BusinessPartnerPortalUpdateSupplierDocumentByIdInput,
  BusinessPartnerPortalUpdateSupplierDocumentsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = businessPartnerPortalSupplierDocumentTable;
    this.queryKey = 'businessPartnerPortalSupplierDocument';
    this.aggregateName = 'BusinessPartnerPortalSupplierDocument';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
