import Anthropic from '@anthropic-ai/sdk';
import type {
  ToolsAgentProvider,
  ToolsAgentProviderAnswer,
  ToolsAgentProviderCapabilities,
  ToolsAgentProviderCheck,
  ToolsAgentProviderCheckInput,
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
import {
  ToolsAgentRunError,
  type ToolsAgentRunErrorCode,
  type ToolsAgentUsage,
} from '@bridges/tools/agent/index.js';
import { Inject, Injectable } from '@nestjs/common';

const NAME = 'anthropic';
const API_KEY_ENV = 'ANTHROPIC_API_KEY';
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
// A person, or the boot, waits for the check: it gives up early and asks once.
const CHECK_OPTIONS = { timeout: 10_000, maxRetries: 0 };
// Result types of a batch request that say the account or the model cannot serve any request.
const CODE_BY_ERROR_TYPE: Record<string, ToolsAgentRunErrorCode> = {
  authentication_error: 'REJECTED_CREDENTIAL',
  billing_error: 'REJECTED_CREDENTIAL',
  permission_error: 'REJECTED_CREDENTIAL',
  not_found_error: 'UNUSABLE_MODEL',
};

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

  async check(version: ToolsAgentProviderCheckInput): Promise<ToolsAgentProviderCheck> {
    if (!this.isConfigured()) {
      return {
        ok: false,
        message: `The environment variable ${API_KEY_ENV} has no value. Set it and check again`,
      };
    }

    try {
      const model = await this.client().models.retrieve(version.model, {}, CHECK_OPTIONS);
      const problem = findProblem(model, version, this.capabilities.effortLevels);

      return {
        ok: !problem,
        ...(problem ? { message: problem } : {}),
        ...lifecycleOf(model),
      };
    } catch (error) {
      return { ok: false, message: checkFailure(error, version.model) };
    }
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
    let reported: { usage: ToolsAgentUsage; model: string } | undefined;

    let message: Anthropic.Message;
    try {
      const stream = client.messages.stream(params);
      // Leaving this loop early aborts the request.
      for await (const event of stream) {
        // From the event: the SDK drops its message once the response ends, even with events left.
        if (event.type === 'message_start') {
          const { usage, model } = event.message;
          reported = { usage: toUsage(usage), model };
          yield { type: 'usage', ...reported };
        }
        if (event.type === 'message_delta' && reported) {
          const { input_tokens, output_tokens } = event.usage;
          reported.usage = {
            inputTokens: input_tokens ?? reported.usage.inputTokens,
            outputTokens: output_tokens,
          };
          yield { type: 'usage', ...reported };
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
        if (result.type === 'errored') {
          return ended('ended as errored', CODE_BY_ERROR_TYPE[result.error?.error?.type]);
        }
        if (result.type !== 'succeeded') return ended(`ended as ${result.type}`);

        try {
          return { status: 'ANSWERED', answer: readMessage(result.message) };
        } catch (error) {
          return { status: 'FAILED', error: error as ToolsAgentRunError };
        }
      }

      return ended('holds no result');
    } catch (error) {
      // Of the batch, not of the model: deleted, or of the account of an earlier credential.
      if (error instanceof Anthropic.NotFoundError) return ended('no longer exists');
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

function ended(
  how: string,
  code: ToolsAgentRunErrorCode = 'DEFERRED_ENDED',
): ToolsAgentProviderDeferredResult {
  return {
    status: 'FAILED',
    error: new ToolsAgentRunError(code, `The Anthropic batch request ${how}`),
  };
}

/** Why the model cannot serve the version. A field the API does not report is no problem. */
function findProblem(
  model: Anthropic.ModelInfo,
  { model: name, effort, maxTokens, takesDocuments }: ToolsAgentProviderCheckInput,
  effortLevels: readonly string[],
): string | undefined {
  const { capabilities, max_tokens: limit, lifecycle } = model;
  const another = 'Activate a version with another model';

  if (lifecycle === 'retired') return `The model ${name} is retired. ${another}`;
  if (!effortLevels.includes(effort)) {
    return `The provider "${NAME}" has no effort "${effort}" for the model ${name}`;
  }
  const lacking = lackingCapability(capabilities, effort, takesDocuments);
  if (lacking) return `The model ${name} does not ${lacking}. ${another}`;
  if (typeof limit === 'number' && maxTokens > limit) {
    return `The model ${name} writes at most ${limit} tokens and the version asks for ${maxTokens}`;
  }

  return undefined;
}

/** What the version asks of the model and the API reports it lacks. */
function lackingCapability(
  capabilities: Anthropic.ModelInfo['capabilities'],
  effort: string,
  takesDocuments: boolean,
): string | undefined {
  if (capabilities?.structured_outputs?.supported === false) return 'support structured outputs';
  if (takesDocuments && capabilities?.pdf_input?.supported === false) {
    return 'read PDF documents, which the agent takes';
  }
  if (refusesEffort(capabilities, effort)) return `support the effort "${effort}"`;

  return undefined;
}

function refusesEffort(capabilities: Anthropic.ModelInfo['capabilities'], effort: string): boolean {
  const efforts = capabilities?.effort;
  const level = efforts?.[effort as keyof Anthropic.EffortCapability];

  return efforts?.supported === false || (typeof level === 'object' && level?.supported === false);
}

function lifecycleOf({
  id,
  lifecycle,
  deprecated_at: deprecatedAt,
  retires_at: retiresAt,
}: Anthropic.ModelInfo): Pick<ToolsAgentProviderCheck, 'modelRetiresAt' | 'modelWarning'> {
  const since = deprecatedAt ? ` since ${dayOf(deprecatedAt)}` : '';

  return {
    modelRetiresAt: retiresAt ? dayOf(retiresAt) : null,
    modelWarning:
      lifecycle === 'deprecated' ? `The provider deprecated the model ${id}${since}` : null,
  };
}

function dayOf(instant: string): string {
  return new Date(instant).toISOString().slice(0, 10);
}

function checkFailure(error: unknown, model: string): string {
  const { code, message } = toolsAgentProviderFailure(NAME, error);

  if (code === 'REJECTED_CREDENTIAL') {
    return `${message}. Set a valid ${API_KEY_ENV}, or fix the credit of its account`;
  }
  if (code === 'UNUSABLE_MODEL') {
    return `The model ${model} does not exist or this account cannot use it (${message})`;
  }
  if (typeof (error as { status?: unknown } | null)?.status !== 'number') {
    return `The provider did not answer. Check the network and check again (${message})`;
  }

  return `${message}. Check again later`;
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
