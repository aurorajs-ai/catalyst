/**
 * Thrown when an LLM provider rate-limits the call (HTTP 429). Calques `SourceRateLimitedError`.
 */
export class LlmRateLimitedError extends Error {
  constructor(
    public readonly providerId: string,
    public readonly retryAfterMs?: number,
  ) {
    super(`LLM provider "${providerId}" is rate-limited.`);
    this.name = 'LlmRateLimitedError';
  }
}
