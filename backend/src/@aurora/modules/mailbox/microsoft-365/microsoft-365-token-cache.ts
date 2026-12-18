import { createHash } from 'node:crypto';

import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../mailbox-reader.error.js';
import { Microsoft365Connection } from './microsoft-365-connection.js';
import { readMicrosoftBody, sendMicrosoftRequest } from './microsoft-graph-request.js';
import { GraphTokenResponse } from './microsoft-graph.types.js';

const GRAPH_SCOPE = 'https://graph.microsoft.com/.default';
const EXPIRY_MARGIN_MS = 60_000;

interface CachedToken {
  accessToken: string;
  expiresAt: number;
}

type TokenIdentity = Pick<Microsoft365Connection, 'tenantId' | 'clientId' | 'clientSecret'>;

function isTokenResponse(body: unknown): body is GraphTokenResponse {
  if (typeof body !== 'object' || body === null) {
    return false;
  }
  const candidate = body as Record<string, unknown>;
  return typeof candidate.access_token === 'string' && typeof candidate.expires_in === 'number';
}

/**
 * App-only client-credentials tokens, cached in memory per adapter instance. The key includes a
 * SHA-256 digest of the client secret: without it a mailbox configured with the right client but a
 * wrong secret would ride on another mailbox's valid token and its connection test would pass.
 * The digest is the only form of the secret kept beyond the call.
 */
export class Microsoft365TokenCache {
  private readonly tokens = new Map<string, CachedToken>();

  constructor(private readonly fetchImpl: typeof fetch) {}

  async getToken(identity: TokenIdentity): Promise<string> {
    const key = this.keyOf(identity);
    const cached = this.tokens.get(key);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.accessToken;
    }

    const token = await this.requestToken(identity);
    this.tokens.set(key, token);
    return token.accessToken;
  }

  evict(identity: TokenIdentity): void {
    this.tokens.delete(this.keyOf(identity));
  }

  private keyOf(identity: TokenIdentity): string {
    const secretDigest = createHash('sha256').update(identity.clientSecret).digest('hex');
    return `${identity.tenantId}|${identity.clientId}|${secretDigest}`;
  }

  private async requestToken(identity: TokenIdentity): Promise<CachedToken> {
    const response = await sendMicrosoftRequest(this.fetchImpl, {
      url: `https://login.microsoftonline.com/${encodeURIComponent(identity.tenantId)}/oauth2/v2.0/token`,
      method: 'POST',
      // A client-credentials token request has no side effect, so repeating it is safe.
      idempotent: true,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: identity.clientId,
        client_secret: identity.clientSecret,
        scope: GRAPH_SCOPE,
      }).toString(),
      // The request is fully built here, so a 400 can only come from the tenant, client or secret
      // (an unknown tenant answers 400 invalid_request, not invalid_client).
      credentialStatuses: [400],
    });

    const body: unknown = await readMicrosoftBody(() => response.json());
    if (!isTokenResponse(body)) {
      throw new MailboxReaderError(
        MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE,
        'The Microsoft token endpoint answered without a usable access token',
      );
    }

    return {
      accessToken: body.access_token,
      expiresAt: Date.now() + body.expires_in * 1000 - EXPIRY_MARGIN_MS,
    };
  }
}
