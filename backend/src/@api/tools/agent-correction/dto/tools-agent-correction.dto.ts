/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-correction.module.yaml
 */
import { ToolsAgentCorrectionStatusEnum } from '@api/graphql.js';
import { ToolsAgentRunDto } from '@api/tools/agent-run/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsAgentCorrectionDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier of the correction. UUID v4 format, generated on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description: 'Auto-incrementing number used for stable sorting and internal ordering.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description: 'Run that answered. Deleting or erasing the run removes its corrections.',
    example: '9d2855ee-6482-556a-bdbe-a3a8ecdfe6a0',
  })
  runId: string;

  @ApiProperty({
    type: () => ToolsAgentRunDto,
    description: 'ToolsAgentRun [input here api field description]',
  })
  run?: WrapperType<ToolsAgentRunDto>;

  @ApiProperty({
    type: String,
    description: 'Output field that differs, such as `header.total` or an item of a keyed list.',
  })
  fieldPath: string;

  @ApiProperty({
    type: Object,
    description: 'Value the model answered. Null when the model answered none.',
  })
  answeredValue?: any;

  @ApiProperty({
    type: Object,
    description: 'Value the person accepted. Null when the person left the field empty.',
  })
  finalValue?: any;

  @ApiProperty({
    enum: ToolsAgentCorrectionStatusEnum,
    description:
      'PENDING: not classified. AGENT_ERROR: the model was wrong, so the final value becomes an expectation. DISCARDED: the difference is not an error of the agent.',
  })
  status: ToolsAgentCorrectionStatusEnum;

  @ApiProperty({
    type: String,
    description: 'Instant the correction was created. Set automatically.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Instant of the last change of the correction. Set automatically.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description: 'Column required by the module contract. Not used: a delete removes the row.',
  })
  deletedAt?: string;
}
