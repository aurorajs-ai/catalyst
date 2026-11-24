/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier of the legal-entity profile row. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Whether the extraction must find this field for an invoice of this legal entity to be considered complete. Read by the extraction flow to decide which absent fields need a review. Defaults to false.',
  })
  isRequired?: boolean;

  @ApiProperty({
    type: String,
    description:
      'Context written for this legal entity only, kept apart from the dictionary context so a model knows what is specific here. NULL means this row adds no context of its own. When this row wins the merge, a NULL or empty context does not fall back to the global row.',
  })
  context?: string;

  @ApiProperty({
    type: Array,
    description:
      'Values the field is expected to take for this legal entity, typed by the administrator (for example the codes of a closed list). Plain values without identity, never ids of other aggregates, so an array is the right shape (category 1 of the JSONB/array rule in catalyst-schema, like iam/account.tags). Each entry holds up to 128 characters. NULL or empty means no restriction is declared; the values are not validated against the extraction output yet.',
  })
  admittedValues?: string[];
}
