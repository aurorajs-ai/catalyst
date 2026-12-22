import Anthropic from '@anthropic-ai/sdk';
import type {
  ToolsAgentProvider,
  ToolsAgentProviderAnswer,
  ToolsAgentProviderCapabilities,
  ToolsAgentProviderCheck,
  ToolsAgentProviderDeferredResult,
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

const NAME = 'anthropic';
const API_KEY_ENV = 'ANTHROPIC_API_KEY';
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

@Injectable()
export class ToolsAnthropicAgentProviderService implements ToolsAgentProvider {
  readonly name = NAME;
  readonly capabilities: ToolsAgentProviderCapabilities = {
    documents: true,
    streaming: true,
    deferred: true,
    effortLevels: ['low', 'medium', 'high', 'xhigh', 'max'] satisfies NonNullable<
      Anthropic.OutputConfig['effort']
    >[],
  };
  // One monitored fetch for every client: the SDK client itself is rebuilt per call.
  private readonly monitoredFetch: typeof fetch;

  constructor(@Inject(AUDITING_HTTP_MONITOR) httpMonitor: HttpMonitor) {
    this.monitoredFetch = httpMonitor.createFetch({ system: NAME, level: 'METADATA' });
  }

  isConfigured(): boolean {
    return Boolean(process.env[API_KEY_ENV]?.trim());
  }

  // Fails closed until the check of task 5.7 exists: no version may be activated unchecked.
  async check(): Promise<ToolsAgentProviderCheck> {
    return { ok: false, message: 'The Anthropic check is not implemented yet' };
  }

  async generate(request: ToolsAgentProviderRequest): Promise<ToolsAgentProviderAnswer> {
    const client = this.client();
    const params = buildParams(request);

    let message: Anthropic.Message;
    try {
      message = await client.messages.stream(params).finalMessage();
    } catch (error) {
      throw toolsAgentProviderFailure(NAME, error);
    }

    return readMessage(message);
  }

  async *stream(request: ToolsAgentProviderRequest): AsyncGenerator<ToolsAgentProviderStreamEvent> {
    const client = this.client();
    const params = buildParams(request);
    let reported: { usage?: ToolsAgentUsage; model?: string } = {};

    let message: Anthropic.Message;
    try {
      const stream = client.messages.stream(params);
      // Leaving this loop early aborts the request.
      for await (const event of stream) {
        if (event.type === 'message_start' || event.type === 'message_delta') {
          const { usage, model } = stream.currentMessage!;
          reported = { usage: toUsage(usage), model };
          yield { type: 'usage', usage: toUsage(usage), model };
        }
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
          yield { type: 'text-delta', text: event.delta.text };
        }
      }
      message = await stream.finalMessage();
    } catch (error) {
      throw toolsAgentProviderFailure(NAME, error, reported);
    }

    yield { type: 'answer', answer: readMessage(message) };
  }

  async submit(request: ToolsAgentProviderRequest, id: string): Promise<{ reference: string }> {
    const client = this.client();
    const params = buildParams(request);

    try {
      const batch = await client.messages.batches.create({
        requests: [{ custom_id: id, params }],
      });

      return { reference: batch.id };
    } catch (error) {
      throw toolsAgentProviderFailure(NAME, error);
    }
  }

  async collect(reference: string): Promise<ToolsAgentProviderDeferredResult> {
    const client = this.client();

    try {
      const batch = await client.messages.batches.retrieve(reference);
      if (batch.processing_status !== 'ended') return { status: 'PENDING' };

      // A batch of the runner holds one request.
      for await (const { result } of await client.messages.batches.results(reference)) {
        if (result.type !== 'succeeded') return ended(`ended as ${result.type}`);

        try {
          return { status: 'ANSWERED', answer: readMessage(result.message) };
        } catch (error) {
          return { status: 'FAILED', error: error as ToolsAgentRunError };
        }
      }

      return ended('holds no result');
    } catch (error) {
      throw toolsAgentProviderFailure(NAME, error);
    }
  }

  private client(): Anthropic {
    return new Anthropic({
      apiKey: toolsAgentProviderVariable(API_KEY_ENV),
      fetch: this.monitoredFetch,
    });
  }
}

function ended(how: string): ToolsAgentProviderDeferredResult {
  return {
    status: 'FAILED',
    error: new ToolsAgentRunError('DEFERRED_ENDED', `The Anthropic batch request ${how}`),
  };
}

// The order of the keys is the order of the requests frozen from the calls this adapter replaces.
function buildParams({
  model,
  maxTokens,
  system,
  history,
  documents,
  text,
  outputSchema,
  effort,
}: ToolsAgentProviderRequest): Anthropic.MessageCreateParamsNonStreaming {
  return {
    model,
    max_tokens: maxTokens,
    system,
    messages: [
      ...history.map(({ role, content }) => ({ role, content })),
      {
        role: 'user',
        content:
          documents.length === 0
            ? text
            : [...documents.map(toBlock), { type: 'text' as const, text }],
      },
    ],
    output_config: {
      format: { type: 'json_schema', schema: outputSchema },
      effort: effort as Anthropic.OutputConfig['effort'],
    },
  };
}

function toBlock({
  mediaType,
  content,
}: ToolsAgentProviderRequest['documents'][number]):
  Anthropic.DocumentBlockParam | Anthropic.ImageBlockParam {
  if (mediaType === 'application/pdf') {
    return {
      type: 'document',
      source: { type: 'base64', media_type: mediaType, data: content.toString('base64') },
    };
  }
  if (IMAGE_TYPES.includes(mediaType)) {
    return {
      type: 'image',
      source: {
        type: 'base64',
        media_type: mediaType as Anthropic.Base64ImageSource['media_type'],
        data: content.toString('base64'),
      },
    };
  }

  throw new ToolsAgentRunError(
    'UNSUPPORTED',
    `The Anthropic provider reads PDF, PNG, JPEG, WebP and GIF documents; received ${mediaType}`,
  );
}

function toUsage(usage: { input_tokens: number; output_tokens: number }): ToolsAgentUsage {
  return { inputTokens: usage.input_tokens, outputTokens: usage.output_tokens };
}

function readMessage(message: Anthropic.Message): ToolsAgentProviderAnswer {
  const answered = { usage: toUsage(message.usage), model: message.model };

  if (message.stop_reason === 'refusal' || message.stop_reason === 'max_tokens') {
    throw new ToolsAgentRunError(
      message.stop_reason === 'refusal' ? 'REFUSAL' : 'MAX_TOKENS',
      `The Anthropic model did not finish the answer (stop_reason: ${message.stop_reason})`,
      answered,
    );
  }

  const block = message.content.find((candidate) => candidate.type === 'text');
  if (!block) {
    throw new ToolsAgentRunError(
      'INVALID_ANSWER',
      'The Anthropic answer carries no text block',
      answered,
    );
  }

  return { text: block.text, ...answered };
}
