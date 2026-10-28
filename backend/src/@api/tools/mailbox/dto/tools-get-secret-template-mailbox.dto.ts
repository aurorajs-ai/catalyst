// Hand-authored — NOT @aurora-catalyst-generated. Query string of the `get-secret-template` additionalApi.
import { ToolsMailboxDirectionEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsGetSecretTemplateMailboxQueryDto {
  @ApiProperty({
    enum: ToolsMailboxDirectionEnum,
    description: 'The direction the template is for.',
  })
  direction: ToolsMailboxDirectionEnum;

  @ApiProperty({ type: String, description: "A provider of the direction's set." })
  provider: string;
}
