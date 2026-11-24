/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import { BusinessPartnerPortalExtractionFieldDto } from '@api/business-partner-portal/extraction-field/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalExtractionTemplateFieldDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier of the global profile row. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier. Used for internal ordering and optimized queries.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      "Dictionary field this row configures. Unique: the global level has at most one row per dictionary field. Fixed at creation (createOnly): a row never moves to another field, so its identity stays stable; to configure another field, delete the row and create a new one. Constraint avoided to stay consistent with this bounded context's other relationships; the dictionary reconciliation deletes the rows that point to a removed field.",
    example: 'acff124a-ee0d-5393-9c85-a24ad6da5a79',
  })
  extractionFieldId: string;

  @ApiProperty({
    type: () => BusinessPartnerPortalExtractionFieldDto,
    description: 'BusinessPartnerPortalExtractionField [input here api field description]',
  })
  extractionField?: WrapperType<BusinessPartnerPortalExtractionFieldDto>;

  @ApiProperty({
    type: Boolean,
    description:
      'Whether the extraction must find this field for the invoice to be considered complete when no more specific level says otherwise. Read by the extraction flow to decide which absent fields need a review. Defaults to false.',
  })
  isRequired: boolean;

  @ApiProperty({
    type: String,
    description:
      'Context written for the global level only, kept apart from the dictionary context so a model knows what is specific to this configuration. NULL means this row adds no context of its own. When this row wins the merge, a NULL or empty context does not fall back to a less specific row.',
  })
  context?: string;

  @ApiProperty({
    type: Array,
    description:
      'Values the field is expected to take, typed by the administrator (for example the codes of a closed list). Plain values without identity, never ids of other aggregates, so an array is the right shape (category 1 of the JSONB/array rule in catalyst-schema, like iam/account.tags). Each entry holds up to 128 characters. NULL or empty means no restriction is declared; the values are not validated against the extraction output yet.',
  })
  admittedValues?: string[];

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the row was created. Automatically set on record creation. Part of the audit trail.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last modification of the row. Automatically updated on any field change. Part of the audit trail.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Mandatory framework field. Rows of this module are deleted for real, never marked.',
  })
  deletedAt?: string;
}
