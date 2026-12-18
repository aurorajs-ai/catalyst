import { createHash, createSign } from 'node:crypto';

import {
  MAILBOX_READER_ERROR_CODE,
  MailboxReaderError,
  MailboxReaderErrorCode,
} from '../mailbox-reader.error.js';
import { GoogleConnection } from './google-connection.js';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GMAIL_SCOPE = 'https://mail.google.com/';
const ASSERTION_LIFETIME_SECONDS = 3600;
const REQUEST_TIMEOUT_MS = 30_000;
const EXPIRY_MARGIN_MS = 60_000;

interface CachedToken {
  accessToken: string;
  expiresAt: number;
}

type TokenIdentity = Pick<GoogleConnection, 'clientEmail' | 'privateKey' | 'address'>;

function fail(code: MailboxReaderErrorCode, message: string): MailboxReaderError {
  // Message carries the status only: never a body, a key or a caught error that could echo them.
  return new MailboxReaderError(code, message);
}

function toBase64Url(value: string | Buffer): string {
  return Buffer.from(value).toString('base64url');
}

// Delegated service-account assertion: `sub` is the mailbox the token acts as.
function signAssertion(identity: TokenIdentity): string {
  const issuedAt = Math.floor(Date.now() / 1000);
  const unsigned = [
    toBase64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' })),
    toBase64Url(
      JSON.stringify({
        iss: identity.clientEmail,
        sub: identity.address,
        scope: GMAIL_SCOPE,
        aud: TOKEN_URL,
        iat: issuedAt,
        exp: issuedAt + ASSERTION_LIFETIME_SECONDS,
      }),
    ),
  ].join('.');
  const signature = createSign('RSA-SHA256').update(unsigned).sign(identity.privateKey);
  return `${unsigned}.${toBase64Url(signature)}`;
}

function isTokenResponse(body: unknown): body is { access_token: string; expires_in: number } {
  if (typeof body !== 'object' || body === null) {
    return false;
  }
  const candidate = body as Record<string, unknown>;
  return typeof candidate.access_token === 'string' && typeof candidate.expires_in === 'number';
}

// The request is fully built by this class, so a 400/401/403 can only come from the account, key
// or delegation (an assertion Google refuses answers 400 invalid_grant).
function mapRefusal(status: number): MailboxReaderError {
  const text = `Google answered HTTP ${status}`;
  if (status === 400 || status === 401 || status === 403) {
    return fail(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS, text);
  }
  if (status === 429 || status >= 500) {
    return fail(MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE, text);
  }
  return fail(MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE, text);
}

/**
 * Service-account access tokens for Gmail, cached in memory per adapter instance. The key holds a
 * SHA-256 digest of the private key, so a wrong key for a known account never rides on another
 * key's valid token; the digest is the only form of the key kept beyond the call.
 */
export class GoogleTokenCache {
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

  private keyOf(identity: TokenIdentity): string {
    const keyDigest = createHash('sha256').update(identity.privateKey).digest('hex');
    return `${identity.clientEmail}|${keyDigest}|${identity.address}`;
  }

  private async requestToken(identity: TokenIdentity): Promise<CachedToken> {
    let response: Response;
    try {
      response = await this.fetchImpl(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
          assertion: signAssertion(identity),
        }).toString(),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        // A redirect would leave the token host unchecked; a 3xx is an unexpected response.
        redirect: 'manual',
      });
    } catch {
      throw fail(
        MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE,
        'The connection to the Google token endpoint failed',
      );
    }

    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      throw mapRefusal(response.status);
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw fail(
        MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE,
        'The Google token endpoint answered with a body that could not be read',
      );
    }
    if (!isTokenResponse(body)) {
      throw fail(
        MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE,
        'The Google token endpoint answered without a usable access token',
      );
    }

    return {
      accessToken: body.access_token,
      expiresAt: Date.now() + body.expires_in * 1000 - EXPIRY_MARGIN_MS,
    };
  }
}
