import { FactoryProvider, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

export const OPENAI_CLIENT = Symbol('OPENAI_CLIENT');

/**
 * GOTCHA (verified against openai@6.46.0): unlike the Anthropic SDK, `new OpenAI({apiKey:
 * undefined})` THROWS at construction ("Missing credentials...") when no key and no
 * `OPENAI_API_KEY` env are present — it does NOT wait until the first call. That would break the
 * "never crash boot" invariant (FMP/FRED inert pattern, design "Adapters read API keys inertly").
 * Workaround: pass a non-empty placeholder when the real key is absent, so construction always
 * succeeds; an actual call then fails naturally with a 401 `AuthenticationError` from the OpenAI
 * API, which the transport maps to a typed `LlmDownError` — inert at boot, typed at call time.
 */
const INERT_PLACEHOLDER_KEY = 'sk-unconfigured-inert-placeholder';

const logger = new Logger('OpenAiClientProvider');

export const openaiClientProvider: FactoryProvider<OpenAI> = {
  provide: OPENAI_CLIENT,
  useFactory: (configService: ConfigService) => {
    const apiKey = configService.get<string>('OPENAI_API_KEY', '');

    if (!apiKey) {
      // F6 fix: inert mode was previously silent until the FIRST call failed with a 401 — a
      // boot-time warning surfaces the misconfiguration immediately instead.
      logger.warn(
        'OPENAI_API_KEY is not set — the OpenAI transport is INERT (boot will not crash, but any ' +
          'call routed to "openai" will fail with a typed LlmDownError).',
      );
    }

    return new OpenAI({ apiKey: apiKey || INERT_PLACEHOLDER_KEY });
  },
  inject: [ConfigService],
};
