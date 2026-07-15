import { Provider } from '@nestjs/common';
import { GAP_FINDER_LLM_TRANSPORT } from '../../domain/ports';
import { AnthropicLlmTransport } from './anthropic/anthropic-llm.transport';
import { OpenAiLlmTransport } from './openai/openai-llm.transport';

/**
 * Aggregates BOTH transports into the `GAP_FINDER_LLM_TRANSPORT` array (design D3: both providers
 * live simultaneously, selected per task by the middleware). NestJS has no Angular-style
 * `multi: true` provider flag — a plain `useExisting` binding to the same token would just have
 * the LAST registration win, not collect an array. This factory is the ONE place that
 * legitimately imports both adapter submodules to compose them; it is NEVER re-exported by the
 * `ai/` core barrels (`ai/index.ts`, `ai/domain/index.ts`) — only `gap-finder.module.ts` imports
 * it directly, spread alongside `AnthropicProviders`/`OpenAiProviders`.
 */
export const llmTransportRegistryProviders: Provider[] = [
  {
    provide: GAP_FINDER_LLM_TRANSPORT,
    useFactory: (anthropic: AnthropicLlmTransport, openai: OpenAiLlmTransport) => [
      anthropic,
      openai,
    ],
    inject: [AnthropicLlmTransport, OpenAiLlmTransport],
  },
];
