import Anthropic from '@anthropic-ai/sdk';
import {
  ToolsAssistantModelError,
  type ToolsAssistantModel,
  type ToolsAssistantModelInput,
  type ToolsAssistantModelOutput,
  type ToolsAssistantModelUsage,
} from '@app/tools/assistant-usage/domain/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { Injectable } from '@nestjs/common';
import {
  toolsAnthropicBuildAssistantRequest,
  toolsAnthropicParseAssistantAnswer,
} from '../shared/index.js';

const KEY_PROVIDER_KEY = 'tools.assistant.providerKey';

// Fixed here, not in key-value: design D10 declares no model key. Changing the model is a code change.
export const TOOLS_ANTHROPIC_ASSISTANT_MODEL = 'claude-sonnet-5-5';

@Injectable()
export class ToolsAnthropicAssistantModelService implements ToolsAssistantModel {
  constructor(private readonly keyValueConfig: ToolsKeyValueConfigService) {}

  async ask(input: ToolsAssistantModelInput): Promise<ToolsAssistantModelOutput> {
    // Read on every call so a rotated key applies to the next question. It never leaves this method.
    const apiKey = await this.keyValueConfig.getKeyValue(KEY_PROVIDER_KEY);

    if (typeof apiKey !== 'string' || apiKey.trim().length === 0) {
      throw new ToolsAssistantModelError(
        `Key-value "${KEY_PROVIDER_KEY}" has no value; set it in the key-value configuration.`,
      );
    }

    let message: Anthropic.Message;
    try {
      message = await new Anthropic({ apiKey }).messages.create(
        toolsAnthropicBuildAssistantRequest(input, TOOLS_ANTHROPIC_ASSISTANT_MODEL),
      );
    } catch (error) {
      // Neither the SDK message nor its cause is kept: a failed request may echo the key or the text.
      throw new ToolsAssistantModelError(
        `The Anthropic request failed${error instanceof Error ? ` (${error.name})` : ''}.`,
      );
    }

    // From here the provider spent tokens, so every failure carries them.
    const usage: ToolsAssistantModelUsage = {
      inputTokens: message.usage.input_tokens,
      outputTokens: message.usage.output_tokens,
    };

    if (message.stop_reason === 'refusal' || message.stop_reason === 'max_tokens') {
      throw new ToolsAssistantModelError(
        `The Anthropic model did not finish the answer (stop_reason: ${message.stop_reason}).`,
        usage,
      );
    }

    const textBlock = message.content.find((block) => block.type === 'text');
    if (!textBlock) {
      throw new ToolsAssistantModelError('The Anthropic answer carries no text block.', usage);
    }

    try {
      return { ...toolsAnthropicParseAssistantAnswer(textBlock.text), usage };
    } catch (error) {
      // The parser messages name the shape that failed, never the text of the answer.
      throw new ToolsAssistantModelError(
        error instanceof Error ? error.message : 'The Anthropic answer could not be read.',
        usage,
      );
    }
  }
}
