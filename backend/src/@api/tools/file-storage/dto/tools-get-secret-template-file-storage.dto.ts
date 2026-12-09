// Hand-authored — NOT @aurora-catalyst-generated. Query string of the `get-secret-template` additionalApi.
import { ApiProperty } from '@nestjs/swagger';

export class ToolsGetSecretTemplateFileStorageQueryDto {
  @ApiProperty({ type: String, description: 'A supported provider.' })
  provider: string;
}
