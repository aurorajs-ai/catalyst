import { Provider } from '@nestjs/common';
import { anthropicClientProvider } from './anthropic-client.provider';
import { AnthropicLlmTransport } from './anthropic-llm.transport';

/**
 * Registers the Anthropic transport as an injectable class (design D3). Unlike Angular, NestJS
 * has no `multi: true` provider flag — the `GAP_FINDER_LLM_TRANSPORT` array binding that
 * aggregates BOTH `AnthropicLlmTransport` and `OpenAiLlmTransport` lives in the sibling
 * `llm-transport-registry.providers.ts` (the one place that legitimately knows about both
 * adapters). Calque of `FmpProviders`/`FredProviders` for the per-adapter registration shape.
 */
export const AnthropicProviders: Provider[] = [anthropicClientProvider, AnthropicLlmTransport];
