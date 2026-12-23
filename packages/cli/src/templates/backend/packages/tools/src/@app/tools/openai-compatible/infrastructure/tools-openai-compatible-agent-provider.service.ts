import type {
  ToolsAgentProvider,
  ToolsAgentProviderAnswer,
  ToolsAgentProviderCapabilities,
  ToolsAgentProviderCheck,
  ToolsAgentProviderCheckInput,
  ToolsAgentProviderRequest,
  ToolsAgentProviderStreamEvent,
} from '@app/tools/agent/domain/index.js';
import {
  toolsAgentProviderFailure,
  toolsAgentProviderVariable,
} from '@app/tools/agent/shared/functions/tools-agent-provider-failure.function.js';
import {
  AUDITING_HTTP_MONITOR,
  type HttpMonitor,
} from '@bridges/auditing/http-communication/index.js';
import { ToolsAgentRunError, type ToolsAgentUsage } from '@bridges/tools/agent/index.js';
import { Inject, Injectable } from '@nestjs/common';
import OpenAI from 'openai';

const NAME = 'openai-compatible';
// The server of the local assistant: one variable for one server.
const URL_ENV = 'TOOLS_ASSISTANT_LOCAL_MODEL_URL';
// A person, or the boot, waits for the check: it gives up early and asks once.
const CHECK_OPTIONS = { timeout: 10_000, maxRetries: 0 };

@Injectable()
export class ToolsOpenAiCompatibleAgentProviderService implements ToolsAgentProvider {
  readonly name = NAME;
  readonly capabilities: ToolsAgentProviderCapabilities = {
    documents: false,
    streaming: true,
    deferred: false,
    // Reasoning models leave the answer empty unless reasoning is off.
    effortLevels: ['none'],
  };
  private readonly monitoredFetch: typeof fetch;

  constructor(@Inject(AUDITING_HTTP_MONITOR) httpMonitor: HttpMonitor) {
    this.monitoredFetch = httpMonitor.createFetch({ system: NAME, level: 'METADATA' });
  }

  isConfigured(): boolean {
    return Boolean(process.env[URL_ENV]?.trim());
  }

  async check({
    model,
    effort,
    takesDocuments,
  }: ToolsAgentProviderCheckInput): Promise<ToolsAgentProviderCheck> {
    if (!this.isConfigured()) {
      return {
        ok: false,
        message: `The environment variable ${URL_ENV} has no value. Set it and check again`,
      };
    }
    if (takesDocuments && !this.capabilities.documents) {
      return {
        ok: false,
        message: `The provider "${NAME}" reads no documents and the agent takes documents`,
      };
    }
    if (!this.capabilities.effortLevels.includes(effort)) {
      return { ok: false, message: `The provider "${NAME}" has no effort "${effort}"` };
    }

    try {
      for await (const listed of this.client().models.list(CHECK_OPTIONS)) {
        if (listed.id === model) return { ok: true };
      }

      return { ok: false, message: `The server of ${URL_ENV} does not have the model ${model}` };
    } catch (error) {
      const { message } = toolsAgentProviderFailure(NAME, error);
      const what =
        typeof (error as { status?: unknown } | null)?.status === 'number'
          ? 'The server did not give its model list'
          : 'The server did not answer';

      return { ok: false, message: `${what}. Check ${URL_ENV} and the server (${message})` };
    }
  }

  async generate(request: ToolsAgentProviderRequest): Promise<ToolsAgentProviderAnswer> {
    const client = this.client();
    const params = buildParams(request);

    let completion: OpenAI.Chat.ChatCompletion;
    try {
      completion = await client.chat.completions.create(params);
    } catch (error) {
      throw toolsAgentProviderFailure(NAME, error);
    }

    const choice = completion.choices[0];

    return readAnswer(
      choice?.message.content,
      choice?.finish_reason,
      readUsage(completion.usage),
      completion.model,
    );
  }

  async *stream(request: ToolsAgentProviderRequest): AsyncGenerator<ToolsAgentProviderStreamEvent> {
    const client = this.client();
    const params = buildParams(request);
    let content = '';
    let finishReason: string | null | undefined;
    let usage: ToolsAgentUsage | undefined;
    let model = '';

    try {
      const stream = await client.chat.completions.create({
        ...params,
        stream: true,
        stream_options: { include_usage: true },
      });

      // Leaving this loop early aborts the request.
      for await (const chunk of stream) {
        // An empty id in a later chunk never hides the one an earlier chunk named.
        model = chunk.model || model;
        const reported = readUsage(chunk.usage);
        if (reported) {
          usage = reported;
          yield { type: 'usage', usage, model };
        }

        const choice = chunk.choices[0];
        finishReason = choice?.finish_reason ?? finishReason;
        const delta = choice?.delta?.content;
        if (delta) {
          content += delta;
          yield { type: 'text-delta', text: delta };
        }
      }
    } catch (error) {
      throw toolsAgentProviderFailure(NAME, error, { usage, model });
    }

    yield { type: 'answer', answer: readAnswer(content || null, finishReason, usage, model) };
  }

  async submit(): Promise<never> {
    throw unsupported('deferred calls');
  }

  async collect(): Promise<never> {
    throw unsupported('deferred calls');
  }

  private client(): OpenAI {
    // The SDK refuses to build a client without a key; a local server ignores it.
    return new OpenAI({
      baseURL: toolsAgentProviderVariable(URL_ENV),
      apiKey: 'local',
      fetch: this.monitoredFetch,
    });
  }
}

function unsupported(what: string): ToolsAgentRunError {
  return new ToolsAgentRunError('UNSUPPORTED', `The provider "${NAME}" does not support ${what}`);
}

function buildParams({
  model,
  maxTokens,
  system,
  history,
  documents,
  text,
  outputSchema,
  effort,
}: ToolsAgentProviderRequest): OpenAI.Chat.ChatCompletionCreateParamsNonStreaming {
  if (documents.length > 0) throw unsupported('documents');

  return {
    model,
    // Not `max_completion_tokens`: compatible servers know the older name.
    max_tokens: maxTokens,
    messages: [
      { role: 'system', content: system },
      ...history.map(({ role, content }) => ({ role, content })),
      { role: 'user', content: text },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: { name: 'agent_answer', strict: true, schema: outputSchema },
    },
    reasoning_effort: effort as OpenAI.ReasoningEffort,
  };
}

// A compatible server may omit `usage`: a run needs both counts, so a partial one is none.
function readUsage(usage: unknown): ToolsAgentUsage | undefined {
  const { prompt_tokens: input, completion_tokens: output } = (usage ?? {}) as Record<
    string,
    unknown
  >;

  return typeof input === 'number' && typeof output === 'number'
    ? { inputTokens: input, outputTokens: output }
    : undefined;
}

function readAnswer(
  content: string | null | undefined,
  finishReason: string | null | undefined,
  usage: ToolsAgentUsage | undefined,
  model: string,
): ToolsAgentProviderAnswer {
  if (!usage) {
    throw new ToolsAgentRunError('INVALID_ANSWER', 'The local model answer reports no token usage');
  }

  if (finishReason === 'length' || finishReason === 'content_filter') {
    throw new ToolsAgentRunError(
      finishReason === 'length' ? 'MAX_TOKENS' : 'REFUSAL',
      `The local model did not finish the answer (finish_reason: ${finishReason})`,
      { usage, model },
    );
  }

  if (typeof content !== 'string') {
    throw new ToolsAgentRunError('INVALID_ANSWER', 'The local model answer carries no text', {
      usage,
      model,
    });
  }

  return { text: content, model, usage };
}
