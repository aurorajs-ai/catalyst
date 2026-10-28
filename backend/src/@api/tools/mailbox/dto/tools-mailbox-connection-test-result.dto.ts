// Hand-authored — NOT @aurora-catalyst-generated. REST shape of the result of the connection
// tests of tools/mailbox; the GraphQL twin is declared in ../graphql/tools-mailbox-connection.graphql.
import { ApiProperty } from '@nestjs/swagger';

export class ToolsMailboxConnectionTestResultDto {
  @ApiProperty({
    type: Boolean,
    description:
      'True when the direction works: the inbox was reached, or the test e-mail was accepted by the provider.',
  })
  success: boolean;

  @ApiProperty({
    type: String,
    required: false,
    nullable: true,
    description:
      'Why the test failed: a mailbox port error code or MAILER_DISABLED. Absent on success. Never carries provider text.',
  })
  errorCode?: string;
}
