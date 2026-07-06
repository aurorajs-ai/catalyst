/**
 * Thrown when a source adapter is rate-limited (HTTP 429 exhausted after backoff retries).
 * Ingestion degrades the affected company/peer instead of aborting the whole run (FR-18).
 */
export class SourceRateLimitedError extends Error {
  constructor(
    public readonly sourceId: string,
    public readonly retryAfterMs?: number,
  ) {
    super(`Source "${sourceId}" is rate-limited.`);
    this.name = 'SourceRateLimitedError';
  }
}
