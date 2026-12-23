/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsImportAgentVersionDto {
  @ApiProperty({ type: String, required: true, description: 'Identifier of the new draft' })
  id: string;

  @ApiProperty({ type: String, required: true, description: 'Text of the .agent file' })
  content: string;
}
