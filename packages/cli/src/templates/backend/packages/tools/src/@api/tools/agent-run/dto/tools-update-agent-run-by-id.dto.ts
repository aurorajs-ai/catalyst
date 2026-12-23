/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-run.module.yaml
 */
import { ToolsAgentRunStatusEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class ToolsUpdateAgentRunByIdDto {
  @ApiProperty({
    type: String,
    description: 'Unique identifier of the run. UUID v4 format, generated on creation.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description: 'Version that was run. A version referenced by a run cannot be deleted.',
    example: '90f631d2-cfb0-56f6-bc72-12a71a2af548',
  })
  versionId?: string;

  @ApiProperty({
    type: String,
    description:
      'Model id the provider reported in its answer, which can differ from the one asked for. Null while pending and when no answer arrived.',
  })
  model?: string;

  @ApiProperty({
    enum: ToolsAgentRunStatusEnum,
    description:
      'PENDING: a deferred run not collected yet. COMPLETED: a valid answer was received. FAILED: the call or the validation of the answer failed.',
  })
  status?: ToolsAgentRunStatusEnum;

  @ApiProperty({
    type: Boolean,
    description:
      'Whether the consumer asked for this exact version instead of the active one. A pinned run does not change the state of the agent.',
  })
  isPinned?: boolean;

  @ApiProperty({
    type: Boolean,
    description:
      'Whether the answer was asked to the batch mode of the provider and collected later.',
  })
  isDeferred?: boolean;

  @ApiProperty({
    type: Object,
    description:
      'Input values of the run, without the fields marked as not stored; a document is a reference, never its content. Snapshot without identity. Null once the run is erased.',
  })
  input?: any;

  @ApiProperty({
    type: Object,
    description:
      'Validated answer, without the fields marked as not stored. Null when there is no valid answer and once the run is erased.',
  })
  output?: any;

  @ApiProperty({
    type: Object,
    description:
      'Values a person accepted, in the output shape, as the consumer sent them; an absent field is not compared. Null until sent and once the run is erased.',
  })
  finalValues?: any;

  @ApiProperty({
    type: Number,
    description: 'Tokens sent to the provider. 0 when the provider reported none.',
  })
  inputTokens?: number;

  @ApiProperty({
    type: Number,
    description: 'Tokens received from the provider. 0 when the provider reported none.',
  })
  outputTokens?: number;

  @ApiProperty({
    type: Number,
    description:
      'Duration of the provider call in milliseconds. Null for a deferred run, whose waiting time is not a measure of the version, and while pending.',
  })
  durationMs?: number;

  @ApiProperty({
    type: String,
    description:
      'Why the run failed, naming field paths and never values. Null when it did not fail and once the run is erased.',
  })
  error?: string;

  @ApiProperty({
    type: String,
    description:
      'Reference of the provider with which a deferred answer is collected. Null for other runs and once the run is erased.',
  })
  deferredReference?: string;

  @ApiProperty({
    type: String,
    description:
      'Instant the consumer erased the content of the run. Null while the content is kept.',
  })
  erasedAt?: string;
}
