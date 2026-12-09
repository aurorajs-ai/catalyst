// Hand-authored — NOT @aurora-catalyst-generated. Payload of the `test-unsaved-connection` additionalApi.
import { ToolsFileStorageProviderEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsTestUnsavedConnectionFileStorageDto {
  @ApiProperty({
    enum: ToolsFileStorageProviderEnum,
    description: 'Provider whose adapter parses and tests the secret.',
  })
  provider: ToolsFileStorageProviderEnum;

  @ApiProperty({
    type: String,
    description:
      'PLAINTEXT JSON secret to test. Validated with the adapter parser, as a save would, and never stored, logged or echoed.',
  })
  secret: string;
}
