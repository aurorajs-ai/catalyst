// Hand-authored — NOT @aurora-catalyst-generated. Payload of the `test-inbound-connection` additionalApi.
import { ApiProperty } from '@nestjs/swagger';

export class ToolsTestInboundConnectionMailboxDto {
  @ApiProperty({
    type: String,
    description: 'Identifier of the mailbox whose inbound direction is tested.',
  })
  id: string;
}
