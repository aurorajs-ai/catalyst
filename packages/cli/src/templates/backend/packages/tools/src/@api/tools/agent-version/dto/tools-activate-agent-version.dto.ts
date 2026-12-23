/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsActivateAgentVersionDto {
  @ApiProperty({ type: String, required: true, description: 'Version to activate' })
  id: string;

  @ApiProperty({ type: String, required: false, description: 'Demanded without a passed battery' })
  reason?: string;
}
