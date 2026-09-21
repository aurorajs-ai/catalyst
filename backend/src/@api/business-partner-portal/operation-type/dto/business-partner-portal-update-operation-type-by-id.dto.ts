/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalUpdateOperationTypeByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the operation type. UUID v4 format, generated automatically on creation. Used as primary key for referencing this operation type from any document or configuration that needs to classify a transaction.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Unique operation type code used for identification and system integrations. Should be uppercase and alphanumeric (e.g., "NATIONAL", "INTRA_COMMUNITY", "EXTRA_COMMUNITY"). Required and unique across all operation types because tax eligibility rules and integrations reference the type by this stable key instead of by its display name.',
  })
  code?: string;

  @ApiProperty({
    type: String,
    description:
      'Human-readable name of the operation type displayed in user interfaces and reports (e.g., "National", "Intra-community", "Extra-community"). Required so users can tell operation types apart in selection lists and on invoices, where the code alone is not descriptive enough.',
  })
  name?: string;

  @ApiProperty({
    type: String,
    description:
      'Free-text explanation of the operation type, such as when it applies and which tax treatment it usually implies. NULL indicates no explanation was provided. Meant as guidance for users choosing an operation type; it is never used for business logic.',
  })
  description?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates whether the operation type is currently available for use. When false, the operation type should not be offered for new documents, while records that already reference it stay valid. Prefer deactivating over deleting so historical invoices keep their classification. Required field, defaults to true.',
  })
  isActive?: boolean;
}
