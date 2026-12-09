/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
} from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalExtractionFieldDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier of the dictionary entry. UUID v4 format, generated automatically on creation. Seeded fixed fields use deterministic uuidv5 ids.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier. Used for internal ordering and optimized queries.',
  })
  rowId: number;

  @ApiProperty({
    enum: BusinessPartnerPortalExtractionFieldScopeEnum,
    description:
      'Part of the invoice the field belongs to. HEADER: a field of the purchase invoice header. LINE: a field of an invoice position. Together with origin and code it is unique, so the same code may appear once under each scope and origin. Fixed at creation (createOnly).',
  })
  scope: BusinessPartnerPortalExtractionFieldScopeEnum;

  @ApiProperty({
    type: String,
    description:
      'Identifier of the field. For a FIXED entry it is the Aurora (persisted) field name; for a CUSTOM entry it is the key of the custom field definition, whose maximum length is also 64. Unique within its scope and origin: a FIXED and a CUSTOM entry may share a code, because they are different fields (a fixed value is an invoice column, a custom value lives in the custom field store). Fixed at creation (createOnly).',
  })
  code: string;

  @ApiProperty({
    enum: BusinessPartnerPortalExtractionFieldOriginEnum,
    description:
      'Where the entry comes from. FIXED: a field the extraction reads from the document, seeded once at boot. CUSTOM: a field derived from an active custom field definition, kept in sync by the reconciliation. Tells the reconciliation which rows it owns. Fixed at creation (createOnly).',
  })
  origin: BusinessPartnerPortalExtractionFieldOriginEnum;

  @ApiProperty({
    type: String,
    description:
      'Administrator-written text that tells a model what the field is and where it usually appears in the document. NULL means no context has been written yet. The only column editable after creation.',
  })
  context?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the entry was created. Automatically set on record creation.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last modification of the entry. Automatically updated on any field change.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Mandatory framework field. Rows of this dictionary are deleted for real by the reconciliation, never marked.',
  })
  deletedAt?: string;
}
