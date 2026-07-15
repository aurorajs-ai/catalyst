import { LlmProviderUnavailableError } from './llm-provider-unavailable.error';

/**
 * Thrown when an LLM provider is unreachable — network/5xx exhausted, auth failure, an
 * unconfigured/absent API key, a missing transport for a configured provider id, or a provider
 * that lacks a capability the task requires (e.g. `jsonMode`). Calques `SourceDownError`
 * (`sources/domain/errors`).
 */
export class LlmDownError extends LlmProviderUnavailableError {
  constructor(
    public readonly providerId: string,
    public readonly cause?: unknown,
  ) {
    super(`LLM provider "${providerId}" is down or unconfigured.`);
    this.name = 'LlmDownError';
  }
}
