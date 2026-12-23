/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-case.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsLoadAgentCaseDto {
  @ApiProperty({ type: String, required: true, description: 'Text of the file of cases' })
  content: string;
}
