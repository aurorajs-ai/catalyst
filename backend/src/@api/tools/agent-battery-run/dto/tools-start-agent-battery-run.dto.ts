/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-run.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsStartAgentBatteryRunDto {
  @ApiProperty({ type: String, required: true, description: 'Identifier of the new battery' })
  id: string;

  @ApiProperty({ type: String, required: true, description: 'Version under test' })
  candidateVersionId: string;

  @ApiProperty({ enum: [1, 3, 5], required: false, description: 'Times each case runs' })
  repetitions?: number;
}
