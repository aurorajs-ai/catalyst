export interface SapConnectionPort {
  /**
   * Returns the full Authorization header value for outbound SAP requests.
   * OAuth2 adapters return `Bearer <token>`; Basic auth adapters return `Basic <b64>`.
   * The SapClient forwards this value verbatim — no scheme is hardcoded in the client.
   */
  getAuthorizationHeader(): Promise<string>;
  getBaseUrl(): string;
  /**
   * F7: invalidate any cached credential so the next getAuthorizationHeader() call
   * fetches fresh credentials. No-op for schemes that have no cache (e.g. Basic auth).
   */
  invalidate(): Promise<void>;
}

export const SAP_CONNECTION_PORT = Symbol('SAP_CONNECTION_PORT');
