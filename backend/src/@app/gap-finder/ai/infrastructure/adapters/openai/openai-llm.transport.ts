import { Inject, Injectable } from '@nestjs/common';
import type OpenAI from 'openai';
import { LlmDownError, LlmRateLimitedError } from '../../../domain/errors';
import { LlmCapabilities, LlmUsage, ResolvedLlmRequest } from '../../../domain/ports';
import { OPENAI_CLIENT } from './openai-client.provider';

const PROVIDER_ID = 'openai';
/**
 * OpenAI's `response_format: {type: 'json_object'}` requires the word "json" to appear somewhere
 * in the messages, or the API rejects the request — this suffix satisfies that requirement AND
 * reinforces the instruction, mirroring the Anthropic transport's prompt-based approach.
 */
const JSON_MODE_SYSTEM_SUFFIX =
  '\n\nRespond with valid JSON only, matching the requested schema — no prose, no markdown fences.';

function getStatus(error: unknown): number | undefined {
  return (error as { status?: number }).status;
}

/**
 * SDK-isolated transport (design D2) — the ONLY file besides `openai-client.provider.ts` and this
 * spec that imports `openai`. Never re-exported by the `ai/` core barrels.
 */
@Injectable()
export class OpenAiLlmTransport {
  readonly providerId = PROVIDER_ID;
  readonly capabilities: LlmCapabilities = {
    jsonMode: true,
    webSearch: false,
    promptCache: true,
    batch: false,
  };

  constructor(@Inject(OPENAI_CLIENT) private readonly client: OpenAI) {}

  async invoke(
    req: ResolvedLlmRequest,
  ): Promise<{ text: string; usage: LlmUsage; model: string; stopReason?: string }> {
    try {
      const systemContent = req.jsonMode
        ? `${req.system ?? ''}${JSON_MODE_SYSTEM_SUFFIX}`
        : req.system;

      const messages = [
        ...(systemContent ? [{ role: 'system' as const, content: systemContent }] : []),
        ...req.messages.map((message) => ({ role: message.role, content: message.content })),
      ];

      const response = await this.client.chat.completions.create({
        model: req.model,
        messages,
        max_tokens: req.maxOutputTokens,
        temperature: req.temperature,
        response_format: req.jsonMode ? { type: 'json_object' } : undefined,
      });

      const choice = response.choices[0];
      const cachedTokens = (
        response.usage as { prompt_tokens_details?: { cached_tokens?: number } } | undefined
      )?.prompt_tokens_details?.cached_tokens;
      const promptTokens = response.usage?.prompt_tokens ?? 0;
      // F4 fix: OpenAI's `prompt_tokens` INCLUDES cached-read tokens (unlike Anthropic's
      // `input_tokens`, which excludes them) — subtract `cachedTokens` here so the calculator's
      // `input×inputRate + cached×cachedRate` formula is correct for BOTH providers; floor at 0
      // as a defensive guard against an inconsistent/malformed SDK response.
      const inputTokens = Math.max(promptTokens - (cachedTokens ?? 0), 0);

      return {
        text: choice?.message?.content ?? '',
        usage: {
          inputTokens,
          outputTokens: response.usage?.completion_tokens ?? 0,
          cachedTokens,
        },
        model: response.model,
        stopReason: choice?.finish_reason ?? undefined,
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
