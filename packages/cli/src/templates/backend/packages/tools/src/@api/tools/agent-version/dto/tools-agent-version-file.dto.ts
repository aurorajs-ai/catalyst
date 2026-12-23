/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsAgentVersionFileDto {
  @ApiProperty({ type: String, description: 'Suggested name of the file' })
  fileName: string;

  @ApiProperty({ type: String, description: 'Text of the .agent file' })
  content: string;
}
