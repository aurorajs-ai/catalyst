// Hand-authored — NOT @aurora-catalyst-generated. REST shape of the result of the
// `test-archive-connection` additionalApi; the GraphQL twin is declared in
// ../graphql/business-partner-portal-legal-entity-archiving.graphql.
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalTestArchiveConnectionResultDto {
  @ApiProperty({
    type: Boolean,
    description:
      'True when the archive was reached, authenticated and its base folder is readable.',
  })
  success: boolean;

  @ApiProperty({
    type: String,
    required: false,
    nullable: true,
    description:
      'Why the test failed: an archive port error code (CONFIGURATION_INCOMPLETE, INVALID_CREDENTIALS, HOST_KEY_MISMATCH, CONNECTION_FAILED, UPLOAD_FAILED) or ARCHIVING_DISABLED. Absent on success.',
  })
  errorCode?: string;
}
