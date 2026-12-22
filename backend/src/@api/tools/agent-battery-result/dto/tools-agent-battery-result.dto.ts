/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-battery-result.module.yaml
 */
import { ToolsAgentBatteryRunDto } from '@api/tools/agent-battery-run/index.js';
import { ToolsAgentCaseDto } from '@api/tools/agent-case/index.js';
import { ToolsAgentVersionDto } from '@api/tools/agent-version/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsAgentBatteryResultDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier of the battery result. UUID v4 format, generated on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description: 'Auto-incrementing number used for stable sorting and internal ordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description: 'Battery that produced the result.',
    example: '4b598499-2d74-5c6a-b775-78582f41def0',
  })
  batteryRunId: string;

  @ApiProperty({
    type: () => ToolsAgentBatteryRunDto,
    description: 'ToolsAgentBatteryRun [input here api field description]',
  })
  batteryRun?: WrapperType<ToolsAgentBatteryRunDto>;

  @ApiProperty({
    type: String,
    description:
      'Test case that was run. Deleting the case deletes its results, which hold its data.',
    example: 'cb082978-d6e1-5f38-bd37-cf9694a804fe',
  })
  agentCaseId: string;

  @ApiProperty({
    type: () => ToolsAgentCaseDto,
    description: 'ToolsAgentCase [input here api field description]',
  })
  agentCase?: WrapperType<ToolsAgentCaseDto>;

  @ApiProperty({
    type: String,
    description: 'Version that answered: the candidate or the active one.',
    example: '90f631d2-cfb0-56f6-bc72-12a71a2af548',
  })
  versionId: string;

  @ApiProperty({
    type: () => ToolsAgentVersionDto,
    description: 'ToolsAgentVersion [input here api field description]',
  })
  version?: WrapperType<ToolsAgentVersionDto>;

  @ApiProperty({
    type: Number,
    description: 'Ordinal of the repetition, from 1 to the repetitions of the battery.',
  })
  repetition: number;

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
  inputTokens: number;

  @ApiProperty({
    type: Number,
    description: 'Tokens received from the provider by this execution.',
  })
  outputTokens: number;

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

  @ApiProperty({
    type: String,
    description: 'Instant the battery result was created. Set automatically.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Instant of the last change of the battery result. Set automatically.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description: 'Column required by the module contract. Not used: a delete removes the row.',
  })
  deletedAt?: string;
}
