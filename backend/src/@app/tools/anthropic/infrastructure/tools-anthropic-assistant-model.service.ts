import Anthropic from '@anthropic-ai/sdk';
import {
  ToolsAssistantModelError,
  type ToolsAssistantModel,
  type ToolsAssistantModelInput,
  type ToolsAssistantModelOutput,
  type ToolsAssistantModelStreamEvent,
  type ToolsAssistantModelUsage,
} from '@app/tools/assistant-usage/domain/index.js';
import {
  toolsAssistantExtractAnswerDeltas,
  toolsAssistantParseModelAnswer,
} from '@app/tools/assistant-usage/shared/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import {
  AUDITING_HTTP_MONITOR,
  type HttpMonitor,
} from '@bridges/auditing/http-communication/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { toolsAnthropicBuildAssistantRequest } from '../shared/index.js';

const API_KEY_ENV = 'ANTHROPIC_API_KEY';
const KEY_MODEL = 'tools.assistant.model';

@Injectable()
export class ToolsAnthropicAssistantModelService implements ToolsAssistantModel {
  // One monitored fetch for every client: the SDK client itself is rebuilt per call.
  private readonly monitoredFetch: typeof fetch;

  constructor(
    private readonly keyValueConfig: ToolsKeyValueConfigService,
    @Inject(AUDITING_HTTP_MONITOR) httpMonitor: HttpMonitor,
  ) {
    this.monitoredFetch = httpMonitor.createFetch({ system: 'anthropic', level: 'METADATA' });
  }

  async ask(input: ToolsAssistantModelInput): Promise<ToolsAssistantModelOutput> {
    // Both read on every call, not at boot: `tools` ships to every project with the assistant off,
    // so a project that never uses it boots without the variable. The key never leaves this
    // method, and no default is invented here: an unset value is a configuration error.
    const apiKey = this.readApiKey();
    const model = await this.readText(KEY_MODEL);

    let message: Anthropic.Message;
    try {
      message = await new Anthropic({ apiKey, fetch: this.monitoredFetch }).messages.create(
        toolsAnthropicBuildAssistantRequest(input, model),
      );
    } catch (error) {
      // Neither the SDK message nor its cause is kept: a failed request may echo the key or the text.
      throw new ToolsAssistantModelError(
        `The Anthropic request failed${error instanceof Error ? ` (${error.name})` : ''}.`,
      );
    }

    return this.readMessage(message);
  }

  /**
   * Streams the same request as `ask`. A failure while the stream runs carries no usage (the provider
   * has not reported it); the usage is read from the final message, as in `ask`.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-001
   */
  async *askStream(
    input: ToolsAssistantModelInput,
  ): AsyncGenerator<ToolsAssistantModelStreamEvent> {
    const apiKey = this.readApiKey();
    const model = await this.readText(KEY_MODEL);
    const extractAnswerDelta = toolsAssistantExtractAnswerDeltas();

    let message: Anthropic.Message;
    let stream: ReturnType<Anthropic['messages']['stream']> | undefined;
    try {
      stream = new Anthropic({ apiKey, fetch: this.monitoredFetch }).messages.stream(
        toolsAnthropicBuildAssistantRequest(input, model),
      );

      for await (const event of stream) {
        if (event.type !== 'content_block_delta' || event.delta.type !== 'text_delta') continue;

        const text = extractAnswerDelta(event.delta.text);
        if (text.length > 0) yield { type: 'answer-delta', text };
      }

      message = await stream.finalMessage();
    } catch (error) {
      // Same rule as `ask`: neither the SDK message nor its cause is kept. A break after
      // `message_start` still carries the tokens the provider already reported, so they are billed.
      throw new ToolsAssistantModelError(
        `The Anthropic request failed${error instanceof Error ? ` (${error.name})` : ''}.`,
        usageSoFar(stream),
      );
    }

    yield { type: 'complete', output: this.readMessage(message) };
  }

  /**
   * From here the provider spent tokens, so every failure carries them.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-001
   */
  private readMessage(message: Anthropic.Message): ToolsAssistantModelOutput {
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

/**
 * The usage the SDK stream accumulated from `message_start` and `message_delta`, or `undefined`
 * before the provider reported any. It is read from the snapshot, never from an error.
 */
function usageSoFar(
  stream: ReturnType<Anthropic['messages']['stream']> | undefined,
): ToolsAssistantModelUsage | undefined {
  const usage = stream?.currentMessage?.usage;
  if (typeof usage?.input_tokens !== 'number' || typeof usage.output_tokens !== 'number') {
    return undefined;
  }

  return { inputTokens: usage.input_tokens, outputTokens: usage.output_tokens };
}
