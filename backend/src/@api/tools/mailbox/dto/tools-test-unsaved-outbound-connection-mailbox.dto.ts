// Hand-authored — NOT @aurora-catalyst-generated. Payload of the `test-unsaved-outbound-connection` additionalApi.
import { ToolsMailboxOutboundProviderEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsTestUnsavedOutboundConnectionMailboxDto {
  @ApiProperty({
    enum: ToolsMailboxOutboundProviderEnum,
    description:
      'Outbound provider whose adapter parses the secret and builds the one-shot transport.',
  })
  provider: ToolsMailboxOutboundProviderEnum;

  @ApiProperty({
    type: String,
    description:
      'PLAINTEXT JSON secret to test. Validated with the adapter parser, as a save would, and never stored, logged or echoed.',
  })
  secret: string;

  @ApiProperty({
    type: String,
    description: 'The single e-mail address the test message is sent from.',
  })
  address: string;

  @ApiProperty({
    type: String,
    description: 'The single e-mail address the test message is sent to.',
  })
  recipient: string;
}
