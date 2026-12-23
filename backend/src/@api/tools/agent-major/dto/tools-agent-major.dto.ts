/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-major.module.yaml
 */
import { ToolsAgentMajorStateEnum } from '@api/graphql.js';
import { ToolsAgentDto } from '@api/tools/agent/index.js';
import { WrapperType } from '@aurorajs.dev/core-back';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsAgentMajorDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier of the major version. UUID v4 format, generated on creation.',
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
      'Agent this major version belongs to. An agent with major versions cannot be deleted.',
    example: '54a9241b-b5ad-5208-a8c5-22875415f887',
  })
  agentId: string;

  @ApiProperty({
    type: () => ToolsAgentDto,
    description: 'ToolsAgent [input here api field description]',
  })
  agent?: WrapperType<ToolsAgentDto>;

  @ApiProperty({
    type: Number,
    description:
      'Major version number that the consuming code expects, starting at 1. A new number means a new input or output shape. Unique per agent.',
  })
  number: number;

  @ApiProperty({
    type: Object,
    description:
      'Declared input fields of the agent with their types, as the `.agent` file states them. Templates and test cases are checked against it. Value object without identity.',
  })
  inputDefinition: any;

  @ApiProperty({
    type: String,
    description:
      'JSON Schema of the answer, without descriptions, as text. Stored as text and not as JSON because the order of its keys is the order in which the model writes the answer.',
  })
  outputSchema: string;

  @ApiProperty({
    type: Object,
    description:
      'How each output field is compared (by field path: exact, number, date, text, containsAll or none, with an optional tolerance) and, for each list, the fields that match its items. Not part of the shape: it changes how results are judged.',
  })
  comparators: any;

  @ApiProperty({
    type: Object,
    description: 'Input and output field paths whose values are never written to a run or a log.',
  })
  notStored: any;

  @ApiProperty({
    type: String,
    description:
      'Hash of the names, types, required fields and enum values of the shape. The application refuses to start when the declared hash differs from this one for the same major version.',
  })
  shapeHash: string;

  @ApiProperty({
    enum: ToolsAgentMajorStateEnum,
    description:
      'Result of the last check of the active version. READY: the provider accepts the credential and the model supports what the version asks for. ERROR: the reason is in stateMessage. Null while never checked. Informative only: it never stops a run.',
  })
  state?: ToolsAgentMajorStateEnum;

  @ApiProperty({
    type: String,
    description:
      'What failed and how to fix it when state is ERROR. Never holds a credential. Null otherwise.',
  })
  stateMessage?: string;

  @ApiProperty({
    type: String,
    description: 'Instant of the last state check. Null while never checked.',
  })
  checkedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Calendar day on which the provider reports it will retire the model of the active version. Null when the provider reports none.',
  })
  modelRetiresAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Lifecycle warning the provider reports for the model of the active version, such as a deprecation. It does not change the state. Null when there is none.',
  })
  modelWarning?: string;

  @ApiProperty({
    type: String,
    description: 'Instant the major version was created. Set automatically.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Instant of the last change of the major version. Set automatically.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description: 'Column required by the module contract. Not used: a delete removes the row.',
  })
  deletedAt?: string;
}
