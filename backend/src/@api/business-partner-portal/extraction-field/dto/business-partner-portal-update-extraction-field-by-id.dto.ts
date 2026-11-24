/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalUpdateExtractionFieldByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier of the dictionary entry. UUID v4 format, generated automatically on creation. Seeded fixed fields use deterministic uuidv5 ids.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      'Administrator-written text that tells a model what the field is and where it usually appears in the document. NULL means no context has been written yet. The only column editable after creation.',
  })
  context?: string;
}
