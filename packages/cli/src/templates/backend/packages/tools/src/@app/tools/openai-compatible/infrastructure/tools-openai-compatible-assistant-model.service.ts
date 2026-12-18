import {
  ToolsAssistantModelError,
  type ToolsAssistantModel,
  type ToolsAssistantModelInput,
  type ToolsAssistantModelOutput,
  type ToolsAssistantModelStreamEvent,
  type ToolsAssistantModelUsage,
} from '@app/tools/assistant-usage/domain/index.js';
import {
  TOOLS_ASSISTANT_ANSWER_JSON_SCHEMA,
  toolsAssistantBuildModelMessages,
  toolsAssistantExtractAnswerDeltas,
  toolsAssistantParseModelAnswer,
} from '@app/tools/assistant-usage/shared/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import {
  AUDITING_HTTP_MONITOR,
  type HttpMonitor,
} from '@bridges/auditing/http-communication/index.js';
import { Inject, Injectable } from '@nestjs/common';
import OpenAI from 'openai';

const URL_ENV = 'TOOLS_ASSISTANT_LOCAL_MODEL_URL';
const KEY_MODEL = 'tools.assistant.model';

@Injectable()
export class ToolsOpenAiCompatibleAssistantModelService implements ToolsAssistantModel {
  // One monitored fetch for every client: the SDK client itself is rebuilt per call.
  private readonly monitoredFetch: typeof fetch;

  constructor(
    private readonly keyValueConfig: ToolsKeyValueConfigService,
    @Inject(AUDITING_HTTP_MONITOR) httpMonitor: HttpMonitor,
  ) {
    this.monitoredFetch = httpMonitor.createFetch({
      system: 'openai-compatible',
      level: 'METADATA',
    });
  }

  async ask(input: ToolsAssistantModelInput): Promise<ToolsAssistantModelOutput> {
    // Both read on every call, not at boot: `tools` ships to every project with the assistant off,
    // so a project that never uses it boots without the variable. No default is invented here:
    // an unset value is a configuration error.
    const baseURL = this.readUrl();
    const model = await this.readText(KEY_MODEL);
    let completion: OpenAI.Chat.ChatCompletion;
    try {
      // The SDK refuses to build a client without a key; a local server ignores it.
      completion = await new OpenAI({
        baseURL,
        apiKey: 'local',
        fetch: this.monitoredFetch,
      }).chat.completions.create(this.buildRequest(input, model));
    } catch (error) {
      // Neither the SDK message nor its cause is kept: a failed request may echo the text.
      throw new ToolsAssistantModelError(
        `The local model request failed${error instanceof Error ? ` (${error.name})` : ''}.`,
      );
    }

    const choice = completion.choices[0];
    const content: unknown = choice?.message.content;

    return this.readAnswer(content, choice?.finish_reason, readUsage(completion), completion.model);
  }

  /**
   * Streams the same request as `ask`. A failure while the stream runs carries no usage; the usage
   * is the last chunk, the one with no choices (`include_usage`), as in T-438's spike.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-001
   */
  async *askStream(
    input: ToolsAssistantModelInput,
  ): AsyncGenerator<ToolsAssistantModelStreamEvent> {
    const baseURL = this.readUrl();
    const model = await this.readText(KEY_MODEL);
    const extractAnswerDelta = toolsAssistantExtractAnswerDeltas();

    let content = '';
    let finishReason: string | null | undefined;
    let usage: ToolsAssistantModelUsage | null = null;
    let answeredModel = '';

    try {
      const stream = await new OpenAI({
        baseURL,
        apiKey: 'local',
        fetch: this.monitoredFetch,
      }).chat.completions.create({
        ...this.buildRequest(input, model),
        stream: true,
        stream_options: { include_usage: true },
      });

      for await (const chunk of stream) {
        usage = readUsage(chunk) ?? usage;
        // An empty id in a later chunk never hides the one an earlier chunk named.
        answeredModel = chunk.model || answeredModel;

        const choice = chunk.choices[0];
        if (choice?.finish_reason) finishReason = choice.finish_reason;

        const delta: unknown = choice?.delta?.content;
        if (typeof delta !== 'string' || delta.length === 0) continue;

        content += delta;
        const text = extractAnswerDelta(delta);
        if (text.length > 0) yield { type: 'answer-delta', text };
      }
    } catch (error) {
      // Neither the SDK message nor its cause is kept: a failed request may echo the text.
      throw new ToolsAssistantModelError(
        `The local model request failed${error instanceof Error ? ` (${error.name})` : ''}.`,
      );
    }

    yield {
      type: 'complete',
      output: this.readAnswer(content || undefined, finishReason, usage, answeredModel),
    };
  }

  private buildRequest(input: ToolsAssistantModelInput, model: string) {
    const { system, messages } = toolsAssistantBuildModelMessages(input);

    return {
      model,
      messages: [{ role: 'system' as const, content: system }, ...messages],
      response_format: {
        type: 'json_schema' as const,
        json_schema: {
          name: 'assistant_answer',
          strict: true,
          schema: TOOLS_ASSISTANT_ANSWER_JSON_SCHEMA,
        },
      },
      // Reasoning models (Qwen 3.x) put the JSON in `reasoning_content` and leave `content`
      // empty unless reasoning is off.
      reasoning_effort: 'none' as const,
    };
  }

  /**
   * Turns what the provider returned into the port's output. A missing usage is a failure with
   * none; every later failure carries it so the handler records the tokens.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-001
   */
  private readAnswer(
    content: unknown,
    finishReason: string | null | undefined,
    usage: ToolsAssistantModelUsage | null,
    answeredModel: string,
  ): ToolsAssistantModelOutput {
    if (!usage) {
      throw new ToolsAssistantModelError('The local model answer reports no token usage.');
    }

    if (finishReason === 'length' || finishReason === 'content_filter') {
      throw new ToolsAssistantModelError(
        `The local model did not finish the answer (finish_reason: ${finishReason}).`,
        usage,
      );
    }

    if (typeof content !== 'string') {
      throw new ToolsAssistantModelError('The local model answer carries no text.', usage);
    }

    try {
      return { ...toolsAssistantParseModelAnswer(content), usage, model: answeredModel };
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
