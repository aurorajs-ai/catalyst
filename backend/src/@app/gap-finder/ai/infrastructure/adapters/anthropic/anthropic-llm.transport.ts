import type Anthropic from '@anthropic-ai/sdk';
import { Inject, Injectable } from '@nestjs/common';
import { LlmDownError, LlmRateLimitedError } from '../../../domain/errors';
import { LlmCapabilities, LlmUsage, ResolvedLlmRequest } from '../../../domain/ports';
import { ANTHROPIC_CLIENT } from './anthropic-client.provider';

const PROVIDER_ID = 'anthropic';
const DEFAULT_MAX_OUTPUT_TOKENS = 4096;
/**
 * Anthropic has no native JSON-mode parameter (unlike OpenAI's `response_format`) — jsonMode is
 * achieved by appending an explicit instruction to the system prompt. This is an adapter-internal
 * detail; the port only promises `capabilities.jsonMode: true` is honored, not HOW.
 */
const JSON_MODE_SYSTEM_SUFFIX =
  '\n\nRespond with valid JSON only, matching the requested schema — no prose, no markdown fences.';

function getStatus(error: unknown): number | undefined {
  return (error as { status?: number }).status;
}

/**
 * SDK-isolated transport (design D2) — the ONLY file besides `anthropic-client.provider.ts` and
 * this spec that imports `@anthropic-ai/sdk`. Never re-exported by the `ai/` core barrels.
 */
@Injectable()
export class AnthropicLlmTransport {
  readonly providerId = PROVIDER_ID;
  readonly capabilities: LlmCapabilities = {
    jsonMode: true,
    webSearch: false,
    promptCache: true,
    batch: false,
  };

  constructor(@Inject(ANTHROPIC_CLIENT) private readonly client: Anthropic) {}

  async invoke(
    req: ResolvedLlmRequest,
  ): Promise<{ text: string; usage: LlmUsage; model: string; stopReason?: string }> {
    try {
      const response = await this.client.messages.create({
        model: req.model,
        max_tokens: req.maxOutputTokens ?? DEFAULT_MAX_OUTPUT_TOKENS,
        system: req.jsonMode ? `${req.system ?? ''}${JSON_MODE_SYSTEM_SUFFIX}` : req.system,
        temperature: req.temperature,
        messages: req.messages.map((message) => ({ role: message.role, content: message.content })),
      });

      const textBlock = response.content.find(
        (block: { type: string }) => block.type === 'text',
      ) as { text?: string } | undefined;

      return {
        text: textBlock?.text ?? '',
        usage: {
          inputTokens: response.usage.input_tokens,
          outputTokens: response.usage.output_tokens,
          cachedTokens: response.usage.cache_read_input_tokens ?? undefined,
        },
        model: response.model,
        stopReason: response.stop_reason ?? undefined,
      };
    } catch (error) {
      const status = getStatus(error);

      if (status === 429) {
        throw new LlmRateLimitedError(PROVIDER_ID);
      }

      throw new LlmDownError(PROVIDER_ID, error);
    }
  }
}
