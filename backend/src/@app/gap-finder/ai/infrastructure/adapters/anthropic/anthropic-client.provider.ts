import Anthropic from '@anthropic-ai/sdk';
import { FactoryProvider, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * DI token for the Anthropic SDK client instance — kept SEPARATE from `AnthropicLlmTransport` so
 * tests can override just the client (`{ provide: ANTHROPIC_CLIENT, useValue: { messages: {
 * create: jest.fn() } } }`, design D10) without touching the transport's mapping logic. The
 * Anthropic SDK constructs fine with an absent/`undefined` key (unlike OpenAI's, see
 * `openai-client.provider.ts`) — the inert-boot behavior (never crash boot) comes for free here.
 */
export const ANTHROPIC_CLIENT = Symbol('ANTHROPIC_CLIENT');

const logger = new Logger('AnthropicClientProvider');

export const anthropicClientProvider: FactoryProvider<Anthropic> = {
  provide: ANTHROPIC_CLIENT,
  useFactory: (configService: ConfigService) => {
    const apiKey = configService.get<string>('ANTHROPIC_API_KEY', '');

    if (!apiKey) {
      // F6 fix: inert mode was previously silent until the FIRST call failed with a typed
      // `LlmDownError` — a boot-time warning surfaces the misconfiguration immediately instead.
      logger.warn(
        'ANTHROPIC_API_KEY is not set — the Anthropic transport is INERT (boot will not crash, ' +
          'but any call routed to "anthropic" will fail with a typed LlmDownError).',
      );
    }

    return new Anthropic({ apiKey: apiKey || undefined });
  },
  inject: [ConfigService],
};
