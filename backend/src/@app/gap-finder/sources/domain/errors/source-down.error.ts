/**
 * Thrown when a source is unreachable — network/5xx exhausted after retries, or the adapter
 * is inert because its required configuration (e.g. FMP_API_KEY) is absent.
 */
export class SourceDownError extends Error {
  constructor(
    public readonly sourceId: string,
    public readonly cause?: unknown,
  ) {
    super(`Source "${sourceId}" is down or unconfigured.`);
    this.name = 'SourceDownError';
  }
}
