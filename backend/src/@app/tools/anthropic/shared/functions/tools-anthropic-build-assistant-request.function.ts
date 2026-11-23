import type Anthropic from '@anthropic-ai/sdk';
import type { ToolsAssistantModelInput } from '@app/tools/assistant-usage/domain/index.js';
import {
  TOOLS_ASSISTANT_ANSWER_JSON_SCHEMA,
  toolsAssistantBuildModelMessages,
} from '@app/tools/assistant-usage/shared/index.js';

export function toolsAnthropicBuildAssistantRequest(
  input: ToolsAssistantModelInput,
  model: string,
): Anthropic.MessageCreateParamsNonStreaming {
  return {
    model,
    max_tokens: 2000,
    ...toolsAssistantBuildModelMessages(input),
    output_config: {
      format: { type: 'json_schema', schema: TOOLS_ASSISTANT_ANSWER_JSON_SCHEMA },
      effort: 'low',
    },
  };
}
