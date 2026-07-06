/**
 * Thrown when a source adapter does not know the requested ticker (e.g. HTTP 404).
 */
export class SourceNotFoundError extends Error {
  constructor(
    public readonly sourceId: string,
    public readonly ticker: string,
  ) {
    super(`Source "${sourceId}" does not know ticker "${ticker}".`);
    this.name = 'SourceNotFoundError';
  }
}
