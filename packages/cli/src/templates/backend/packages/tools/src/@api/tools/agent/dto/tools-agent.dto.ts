/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsAgentDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier of the agent. UUID v4 format, generated on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description: 'Auto-incrementing number used for stable sorting and internal ordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Stable name of the agent inside its bounded context, as its `.agent` file declares it. Code asks for the agent by this value, so it never changes. Unique together with boundedContext.',
  })
  code: string;

  @ApiProperty({
    type: String,
    description:
      'Bounded context that declares the agent, in kebab-case. Written by the application when it registers the agent.',
  })
  boundedContext: string;

  @ApiProperty({
    type: Number,
    description:
      'Number of test cases a field may lose against the active version in a battery without counting as a regression. A non-negative count of cases, not a percentage; 0 means no case may be lost.',
  })
  threshold: number;

  @ApiProperty({
    type: Number,
    description:
      'Maximum tokens (input plus output) the runs of this agent, all versions together, may use in a calendar month (UTC). Non-negative; 0 refuses every run; null means no limit.',
  })
  monthlyTokenLimit?: number;

  @ApiProperty({
    type: String,
    description: 'Instant the agent was created. Set automatically.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Instant of the last change of the agent. Set automatically.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description: 'Column required by the module contract. Not used: a delete removes the row.',
  })
  deletedAt?: string;
}
