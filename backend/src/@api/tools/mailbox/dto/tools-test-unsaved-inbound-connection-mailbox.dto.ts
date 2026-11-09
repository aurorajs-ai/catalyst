// Hand-authored — NOT @aurora-catalyst-generated. Payload of the `test-unsaved-inbound-connection` additionalApi.
import { ToolsMailboxInboundProviderEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsTestUnsavedInboundConnectionMailboxDto {
  @ApiProperty({
    enum: ToolsMailboxInboundProviderEnum,
    description: 'Inbound provider whose adapter parses and tests the secret.',
  })
  provider: ToolsMailboxInboundProviderEnum;

  @ApiProperty({
    type: String,
    description:
      'PLAINTEXT JSON secret to test. Validated with the adapter parser, as a save would, and never stored, logged or echoed.',
  })
  secret: string;

  @ApiProperty({
    type: String,
    description: 'The single e-mail address the inbound connection is tested for.',
  })
  address: string;
}
