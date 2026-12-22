/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsUpdateAgentBatteryResultByIdDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier of the battery result. UUID v4 format, generated on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description: 'Battery that produced the result.',
    example: '4b598499-2d74-5c6a-b775-78582f41def0',
  })
  batteryRunId?: string;

  @ApiProperty({
    type: String,
    description:
      'Test case that was run. Deleting the case deletes its results, which hold its data.',
    example: 'cb082978-d6e1-5f38-bd37-cf9694a804fe',
  })
  agentCaseId?: string;

  @ApiProperty({
    type: String,
    description: 'Version that answered: the candidate or the active one.',
    example: '90f631d2-cfb0-56f6-bc72-12a71a2af548',
  })
  versionId?: string;

  @ApiProperty({
    type: Number,
    description: 'Ordinal of the repetition, from 1 to the repetitions of the battery.',
  })
  repetition?: number;

  @ApiProperty({
    type: Object,
    description: 'Validated answer of this execution. Null when it ended in error.',
  })
  output?: any;

  @ApiProperty({
    type: Object,
    description:
      'Hit (true) or miss (false) per checked field path. Null when it ended in error, which counts as neither.',
  })
  hits?: any;

  @ApiProperty({
    type: Number,
    description: 'Tokens sent to the provider by this execution.',
  })
  inputTokens?: number;

  @ApiProperty({
    type: Number,
    description: 'Tokens received from the provider by this execution.',
  })
  outputTokens?: number;

  @ApiProperty({
    type: Number,
    description: 'Duration of the provider call in milliseconds. Null when no call ended.',
  })
  durationMs?: number;

  @ApiProperty({
    type: String,
    description: 'Why the input could not be prepared or the call failed. Null when it ended well.',
  })
  error?: string;
}
