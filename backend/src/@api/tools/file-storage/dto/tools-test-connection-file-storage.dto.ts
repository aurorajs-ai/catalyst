// Hand-authored — NOT @aurora-catalyst-generated. Payload of the `test-connection` additionalApi.
import { ApiProperty } from '@nestjs/swagger';

export class ToolsTestConnectionFileStorageDto {
  @ApiProperty({ type: String, description: 'Identifier of the file storage to test.' })
  id: string;
}
