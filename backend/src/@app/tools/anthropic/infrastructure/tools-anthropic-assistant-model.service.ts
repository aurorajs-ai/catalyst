import Anthropic from '@anthropic-ai/sdk';
import {
  ToolsAssistantModelError,
  type ToolsAssistantModel,
  type ToolsAssistantModelInput,
  type ToolsAssistantModelOutput,
  type ToolsAssistantModelUsage,
} from '@app/tools/assistant-usage/domain/index.js';
import { toolsAssistantParseModelAnswer } from '@app/tools/assistant-usage/shared/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { Injectable } from '@nestjs/common';
import { toolsAnthropicBuildAssistantRequest } from '../shared/index.js';

const API_KEY_ENV = 'ANTHROPIC_API_KEY';
const KEY_MODEL = 'tools.assistant.model';

@Injectable()
export class ToolsAnthropicAssistantModelService implements ToolsAssistantModel {
  constructor(private readonly keyValueConfig: ToolsKeyValueConfigService) {}

  async ask(input: ToolsAssistantModelInput): Promise<ToolsAssistantModelOutput> {
    // Both read on every call, not at boot: `tools` ships to every project with the assistant off,
    // so a project that never uses it boots without the variable. The key never leaves this
    // method, and no default is invented here: an unset value is a configuration error.
    const apiKey = this.readApiKey();
    const model = await this.readText(KEY_MODEL);

    let message: Anthropic.Message;
    try {
      message = await new Anthropic({ apiKey }).messages.create(
        toolsAnthropicBuildAssistantRequest(input, model),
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
      return { ...toolsAssistantParseModelAnswer(textBlock.text), usage, model: message.model };
    } catch (error) {
      // The parser messages name the shape that failed, never the text of the answer.
      throw new ToolsAssistantModelError(
        error instanceof Error ? error.message : 'The Anthropic answer could not be read.',
        usage,
      );
    }
  }

  private readApiKey(): string {
    const value = process.env[API_KEY_ENV];

    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new ToolsAssistantModelError(
        `The environment variable ${API_KEY_ENV} has no value; set it in backend/.env.`,
      );
    }

    return value;
  }

  private async readText(key: string): Promise<string> {
    const value = await this.keyValueConfig.getKeyValue(key);

    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new ToolsAssistantModelError(
        `Key-value "${key}" has no value; set it in the key-value configuration.`,
      );
    }

    return value;
  }
}
