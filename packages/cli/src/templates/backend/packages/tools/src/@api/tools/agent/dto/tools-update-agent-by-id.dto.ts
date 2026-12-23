/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsUpdateAgentByIdDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier of the agent. UUID v4 format, generated on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Number of test cases a field may lose against the active version in a battery without counting as a regression. A non-negative count of cases, not a percentage; 0 means no case may be lost.',
  })
  threshold?: number;

  @ApiProperty({
    type: Number,
    description:
      'Maximum tokens (input plus output) the runs of this agent, all versions together, may use in a calendar month (UTC). Non-negative; 0 refuses every run; null means no limit.',
  })
  monthlyTokenLimit?: number;
}
