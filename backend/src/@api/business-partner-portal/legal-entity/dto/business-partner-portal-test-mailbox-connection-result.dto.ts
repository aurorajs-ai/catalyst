// Hand-authored — NOT @aurora-catalyst-generated. REST shape of the result of the
// `test-mailbox-connection` additionalApi; the GraphQL twin is declared in
// ../graphql/business-partner-portal-legal-entity-mailbox-connection.graphql.
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalTestMailboxConnectionResultDto {
  @ApiProperty({
    type: Boolean,
    description:
      'True when the mailbox was reached and authenticated, the Inbox exists, and the processed folder exists or was created by this test.',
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

  @ApiProperty({
    type: [String],
    description:
      'Folders this test created because the mailbox lacked them (the processed folder, as a `/`-separated path). Empty when nothing was created or the test failed.',
  })
  createdFolders: string[];
}
