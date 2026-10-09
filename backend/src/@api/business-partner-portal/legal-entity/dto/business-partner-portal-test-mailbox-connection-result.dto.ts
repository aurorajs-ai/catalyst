// Hand-authored — NOT @aurora-catalyst-generated. REST shape of the result of the
// `test-mailbox-connection` additionalApi; the GraphQL twin is declared in
// ../graphql/business-partner-portal-legal-entity-mailbox-connection.graphql.
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalTestMailboxConnectionResultDto {
  @ApiProperty({
    type: Boolean,
    description:
      'True when the mailbox was reached, authenticated and every folder of the ingestion exists.',
  })
  success: boolean;

  @ApiProperty({
    type: String,
    required: false,
    nullable: true,
    description:
      'Why the test failed: a mailbox port error code (INVALID_CREDENTIALS, MAILBOX_UNREACHABLE, FOLDER_NOT_FOUND, PROVIDER_UNAVAILABLE, UNEXPECTED_RESPONSE) or CONFIGURATION_INCOMPLETE. Absent on success.',
  })
  errorCode?: string;
}
