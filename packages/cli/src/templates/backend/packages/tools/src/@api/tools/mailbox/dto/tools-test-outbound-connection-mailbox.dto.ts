// Hand-authored — NOT @aurora-catalyst-generated. Payload of the `test-outbound-connection` additionalApi.
import { ApiProperty } from '@nestjs/swagger';

export class ToolsTestOutboundConnectionMailboxDto {
  @ApiProperty({
    type: String,
    description: 'Identifier of the mailbox whose outbound direction is tested.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description: 'The single e-mail address the test message is sent to.',
  })
  recipient: string;
}
