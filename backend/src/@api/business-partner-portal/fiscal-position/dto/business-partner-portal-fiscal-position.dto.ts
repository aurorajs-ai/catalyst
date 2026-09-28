/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalFiscalPositionDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the fiscal position. UUID v4 format, generated automatically on creation. Used as primary key for referencing this fiscal position from any document or configuration that needs to classify the fiscal relation of a transaction.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier for the fiscal position. Used for internal ordering, human-readable reference, and optimized queries. Provides a stable identifier for database operations and sorting.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Unique fiscal position code used for identification and system integrations. Should be uppercase and alphanumeric (e.g., "NATIONAL_COMPANY", "INTRA_COMMUNITY_COMPANY", "EXTRA_COMMUNITY_COMPANY", "NATIONAL_COMPANY_REVERSE_CHARGE"). Required and unique across all fiscal positions because tax eligibility and integrations reference the fiscal position by this stable key instead of by its display name.',
  })
  code: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the fiscal position displayed in user interfaces and reports (e.g., "National company", "Intra-community company"). Required so users can tell fiscal positions apart in selection lists and on invoices, where the code alone is not descriptive enough.',
  })
  name: string;

  @ApiProperty({
    type: String,
    description:
      'Free-text explanation of the fiscal position, such as when it applies and which tax treatment it implies. NULL indicates no explanation was provided. Meant as guidance for users choosing a fiscal position; it is never used for business logic.',
  })
  description?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates whether the fiscal position is currently available for use. When false, the fiscal position should not be offered for new documents, while records that already reference it stay valid. Prefer deactivating over deleting so historical invoices keep their classification. Required field, defaults to true.',
  })
  isActive: boolean;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the fiscal position was created. Set automatically on record creation. Part of the audit trail of the catalog, used to know when each classification became available.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last modification to this fiscal position. Updated automatically on any change. Used for audit and for cache invalidation of consumers that read the catalog.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Deletion timestamp required by the module contract of the framework. NULL indicates the fiscal position has not been deleted. Kept for schema consistency with the rest of the bounded context.',
  })
  deletedAt?: string;
}
