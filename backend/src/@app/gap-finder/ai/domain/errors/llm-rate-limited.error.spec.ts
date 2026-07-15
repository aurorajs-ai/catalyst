import { LlmRateLimitedError } from './llm-rate-limited.error';

describe('LlmRateLimitedError', () => {
  it('is an Error discriminated by name, carrying the provider id and optional retry-after', () => {
    const error = new LlmRateLimitedError('anthropic', 30_000);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('LlmRateLimitedError');
    expect(error.providerId).toBe('anthropic');
    expect(error.retryAfterMs).toBe(30_000);
    expect(error.message).toContain('anthropic');
  });

  it('allows omitting retryAfterMs', () => {
    const error = new LlmRateLimitedError('openai');

    expect(error.retryAfterMs).toBeUndefined();
  });
});
