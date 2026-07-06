import { SourceRateLimitedError } from './source-rate-limited.error';

describe('SourceRateLimitedError', () => {
  it('is an Error discriminated by name, carrying the source id and optional retry-after', () => {
    const error = new SourceRateLimitedError('fmp', 30_000);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('SourceRateLimitedError');
    expect(error.sourceId).toBe('fmp');
    expect(error.retryAfterMs).toBe(30_000);
    expect(error.message).toContain('fmp');
  });

  it('allows omitting retryAfterMs', () => {
    const error = new SourceRateLimitedError('fmp');

    expect(error.retryAfterMs).toBeUndefined();
  });
});
