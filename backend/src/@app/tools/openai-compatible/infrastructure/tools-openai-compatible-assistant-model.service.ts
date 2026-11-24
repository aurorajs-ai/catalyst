import {
  ToolsAssistantModelError,
  type ToolsAssistantModel,
  type ToolsAssistantModelInput,
  type ToolsAssistantModelOutput,
  type ToolsAssistantModelUsage,
} from '@app/tools/assistant-usage/domain/index.js';
import {
  TOOLS_ASSISTANT_ANSWER_JSON_SCHEMA,
  toolsAssistantBuildModelMessages,
  toolsAssistantParseModelAnswer,
} from '@app/tools/assistant-usage/shared/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';

const URL_ENV = 'TOOLS_ASSISTANT_LOCAL_MODEL_URL';
const KEY_MODEL = 'tools.assistant.model';

@Injectable()
export class ToolsOpenAiCompatibleAssistantModelService implements ToolsAssistantModel {
  constructor(private readonly keyValueConfig: ToolsKeyValueConfigService) {}

  async ask(input: ToolsAssistantModelInput): Promise<ToolsAssistantModelOutput> {
    // Both read on every call, not at boot: `tools` ships to every project with the assistant off,
    // so a project that never uses it boots without the variable. No default is invented here:
    // an unset value is a configuration error.
    const baseURL = this.readUrl();
    const model = await this.readText(KEY_MODEL);
    const { system, messages } = toolsAssistantBuildModelMessages(input);

    let completion: OpenAI.Chat.ChatCompletion;
    try {
      // The SDK refuses to build a client without a key; a local server ignores it.
      completion = await new OpenAI({ baseURL, apiKey: 'local' }).chat.completions.create({
        model,
        messages: [{ role: 'system', content: system }, ...messages],
        response_format: {
          type: 'json_schema',
          json_schema: {
            name: 'assistant_answer',
            strict: true,
            schema: TOOLS_ASSISTANT_ANSWER_JSON_SCHEMA,
          },
        },
        // Reasoning models (Qwen 3.x) put the JSON in `reasoning_content` and leave `content`
        // empty unless reasoning is off.
        reasoning_effort: 'none',
      });
    } catch (error) {
      // Neither the SDK message nor its cause is kept: a failed request may echo the text.
      throw new ToolsAssistantModelError(
        `The local model request failed${error instanceof Error ? ` (${error.name})` : ''}.`,
      );
    }

    const usage = readUsage(completion);
    if (!usage) {
      throw new ToolsAssistantModelError('The local model answer reports no token usage.');
    }

    const choice = completion.choices[0];
    if (choice?.finish_reason === 'length' || choice?.finish_reason === 'content_filter') {
      throw new ToolsAssistantModelError(
        `The local model did not finish the answer (finish_reason: ${choice.finish_reason}).`,
        usage,
      );
    }

    const content: unknown = choice?.message.content;
    if (typeof content !== 'string') {
      throw new ToolsAssistantModelError('The local model answer carries no text.', usage);
    }

    try {
      return { ...toolsAssistantParseModelAnswer(content), usage, model: completion.model };
    } catch (error) {
      // The parser messages name the shape that failed, never the text of the answer.
      throw new ToolsAssistantModelError(
        error instanceof Error ? error.message : 'The local model answer could not be read.',
        usage,
      );
    }
  }

  private readUrl(): string {
    const value = process.env[URL_ENV];

    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new ToolsAssistantModelError(
        `The environment variable ${URL_ENV} has no value; set it in backend/.env.`,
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

// A compatible server may omit `usage`: the ledger needs both counts, so a partial one is none.
function readUsage(completion: unknown): ToolsAssistantModelUsage | null {
  if (typeof completion !== 'object' || completion === null || !('usage' in completion))
    return null;
  const { usage } = completion;
  if (typeof usage !== 'object' || usage === null) return null;
  if (!('prompt_tokens' in usage) || !('completion_tokens' in usage)) return null;
  const { prompt_tokens: input, completion_tokens: output } = usage;

  return typeof input === 'number' && typeof output === 'number'
    ? { inputTokens: input, outputTokens: output }
    : null;
}
