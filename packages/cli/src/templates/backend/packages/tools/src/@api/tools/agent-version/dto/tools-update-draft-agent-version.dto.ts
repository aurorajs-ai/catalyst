/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent-version.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsUpdateDraftAgentVersionDto {
  @ApiProperty({ type: String, required: true, description: 'Identifier of the draft' })
  id: string;

  @ApiProperty({ type: String, required: false, description: 'Provider adapter' })
  provider?: string;

  @ApiProperty({ type: String, required: false, description: 'Model id' })
  model?: string;

  @ApiProperty({ type: String, required: false, description: 'Effort level' })
  effort?: string;

  @ApiProperty({ type: Number, required: false, description: 'Maximum tokens of an answer' })
  maxTokens?: number;

  @ApiProperty({ type: String, required: false, description: 'System prompt' })
  systemPrompt?: string;

  @ApiProperty({ type: String, required: false, description: 'Template of the user message' })
  messageTemplate?: string;

  @ApiProperty({ type: Object, required: false, description: 'Output field descriptions by path' })
  descriptions?: Record<string, string>;
}
