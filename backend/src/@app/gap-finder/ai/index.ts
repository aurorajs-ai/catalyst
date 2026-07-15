/**
 * Core barrel — application + domain ONLY. NEVER re-exports
 * `infrastructure/adapters/{anthropic,openai}` (design D2 SDK-isolation invariant, guarded by
 * `ai-sdk-isolation.spec.ts`). The SDK-bearing `*.providers.ts` bindings
 * (`AnthropicProviders`/`OpenAiProviders`) are imported directly by `gap-finder.module.ts` from
 * their own submodules, exactly like `FmpProviders`/`FredProviders`.
 */
import { Provider } from '@nestjs/common';
import {
  BudgetCheckService,
  BudgetedLlmProviderService,
  CostCalculatorService,
  PeerCurationService,
  ResolveTaskConfigService,
} from './application';
import { GAP_FINDER_LLM_PROVIDER } from './domain';

export * from './application';
export * from './domain';

/**
 * `ai/` application services, spread into `gap-finder.module.ts`'s MANUALLY-MAINTAINED block
 * alongside `AnthropicProviders`/`OpenAiProviders`. Binds the mandatory middleware
 * (`BudgetedLlmProviderService`) as the ONLY `GAP_FINDER_LLM_PROVIDER` implementation (design D4).
 *
 * F6 fix: `GAP_FINDER_LLM_PROVIDER` binds via `useExisting`, NOT `useClass` — `useClass` would
 * make Nest instantiate a SECOND, independent `BudgetedLlmProviderService` instance for the
 * token (distinct from the one injectable-by-class elsewhere), silently doubling the service
 * graph. `useExisting` aliases the token to the SAME singleton instance already registered above.
 */
export const GapFinderAiServices: Provider[] = [
  ResolveTaskConfigService,
  BudgetCheckService,
  CostCalculatorService,
  BudgetedLlmProviderService,
  PeerCurationService,
  { provide: GAP_FINDER_LLM_PROVIDER, useExisting: BudgetedLlmProviderService },
];
