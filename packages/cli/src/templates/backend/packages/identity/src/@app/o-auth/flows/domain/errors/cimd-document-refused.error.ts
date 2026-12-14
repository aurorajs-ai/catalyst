/**
 * A CIMD document could not be obtained: the host is not allowed, the fetch failed or the body
 * is not acceptable. Not an HTTP error: the authorize handler turns it into HTTP 400, and the
 * `reason` is for the log only, never for the response.
 */
export class OAuthCimdDocumentRefusedError extends Error {
  constructor(readonly reason: string) {
    super(`CIMD document refused: ${reason}`);
    this.name = 'OAuthCimdDocumentRefusedError';
  }
}
