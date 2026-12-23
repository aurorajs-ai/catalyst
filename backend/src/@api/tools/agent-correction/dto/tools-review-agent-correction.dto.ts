/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsReviewAgentCorrectionDto {
  @ApiProperty({ type: String, required: true, description: 'Difference to classify' })
  id: string;

  @ApiProperty({ enum: ['AGENT_ERROR', 'DISCARDED'], required: true })
  status: 'AGENT_ERROR' | 'DISCARDED';
}
