export const OAUTH_CIMD_DOCUMENT_FETCHER = Symbol('OAUTH_CIMD_DOCUMENT_FETCHER');

/** The JSON object served at a CIMD `client_id` URL. Only the members the checks read are named. */
export type OAuthCimdDocument = Record<string, unknown>;

export interface OAuthCimdDocumentFetcher {
  /**
   * Downloads the Client ID Metadata Document at `clientIdUrl`. Resolves only with a JSON object;
   * every refusal (host not allowed, transport failure, bad status, oversize body, not an object)
   * rejects with `OAuthCimdDocumentRefusedError`.
   */
  fetch(clientIdUrl: string): Promise<OAuthCimdDocument>;
}
