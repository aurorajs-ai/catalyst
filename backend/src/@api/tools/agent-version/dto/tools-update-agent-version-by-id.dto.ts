/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ToolsAgentVersionStatusEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsUpdateAgentVersionByIdDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier of the version. UUID v4 format, generated on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description: 'Major version, and therefore shape, this content belongs to.',
    example: '0c54772e-d143-51d3-92bc-195b44227bfc',
  })
  majorId?: string;

  @ApiProperty({
    type: Number,
    description:
      'Minor version number inside the major version, starting at 0 (the content declared in the `.agent` file). Unique per major version.',
  })
  minor?: number;

  @ApiProperty({
    enum: ToolsAgentVersionStatusEnum,
    description:
      'Lifecycle. DRAFT: editable, not used by runs unless a battery runs it. ACTIVE: the one runs use; one per major version. RETIRED: was active; immutable, can be pinned or activated again.',
  })
  status?: ToolsAgentVersionStatusEnum;

  @ApiProperty({
    type: String,
    description:
      'Name of the provider adapter that answers, such as `anthropic` or `openai-compatible`.',
  })
  provider?: string;

  @ApiProperty({
    type: String,
    description: 'Model id asked from the provider.',
  })
  model?: string;

  @ApiProperty({
    type: String,
    description:
      'Reasoning effort level asked from the model, in the vocabulary of the provider adapter.',
  })
  effort?: string;

  @ApiProperty({
    type: Number,
    description:
      'Maximum number of tokens the model may generate in one answer. A positive integer.',
  })
  maxTokens?: number;

  @ApiProperty({
    type: String,
    description: 'System instructions sent with every run of this version.',
  })
  systemPrompt?: string;

  @ApiProperty({
    type: String,
    description:
      'Handlebars template of the user message, limited to the input fields of the major version and a closed set of helpers. Values are inserted as data and never evaluated.',
  })
  messageTemplate?: string;

  @ApiProperty({
    type: Object,
    description:
      'Descriptions of the output fields by field path, added to the schema of the major version before it is sent to the provider.',
  })
  descriptions?: any;
}
